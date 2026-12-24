import { t } from "../data/messages.js";
import { displayLocale } from "../data/language.js";
import React,{useRef,useState,useEffect,lazy,Suspense} from 'react';
import {useNavigate,useLocation} from 'react-router-dom';
import {useApp} from '../context/ScreenContext.jsx';
import {BrandIcon, BrandVisual} from '../components/BrandVisual.jsx';
import HomeWeek from '../components/HomeWeek.jsx';
import { parseDate } from '../data/schedule.js';
import {services,localDate,serviceRate,uid} from '../data/workflow.js';
import { canDiscoverHelper, coversServiceArea } from '../data/helperDashboard.js';
import { profilePortrait } from '../data/helperPortrait.js';
import '../styles/booking-form.css';
const BookingMap=lazy(()=>import('../components/BookingMap.jsx'));
const taskOptions={Nanny:['School runs','Kids’ meals','Homework help','Bath & bedtime','Light tidying','Overnight care'],Cleaning:['Floors & surfaces','Kitchen','Bathrooms','Laundry','Deep cleaning','Windows'],Cooking:['Daily meals','Meal prep','Special diet','Grocery planning'],Nursing:['Personal care','Medication reminders','Mobility support','Overnight care'],Gardening:['Watering','Pruning','Plant care','Lawn care'],Driving:['School runs','Daily commute','Errands','Long journeys']};

function BookingCalendar({ selected, onSelect }) {
  const today = localDate();
  const [start, setStart] = useState(() => selected > today && parseDate(selected) ? selected : today);
  const first = parseDate(start);
  const end = new Date(first);
  end.setDate(end.getDate() + 6);
  const formatter = new Intl.DateTimeFormat(displayLocale('en-GB'), { day: 'numeric', month: 'short' });
  function move(days) {
    const date = new Date(first);
    date.setDate(date.getDate() + days);
    setStart(localDate(date) < today ? today : localDate(date));
  }
  return <>
    <div className="booking-calendar-controls">
      <button type="button" aria-label={t('Previous week')} disabled={start <= today} onClick={() => move(-7)}><BrandIcon name="back" /></button>
      <span aria-live="polite">{formatter.formatRange(first, end)}</span>
      <button type="button" aria-label={t('Next week')} onClick={() => move(7)}><BrandIcon name="chevron" /></button>
    </div>
    <HomeWeek selected={selected} onSelect={onSelect} startDate={first} selectionId="booking-week-selected" dateOnly />
    <label className="booking-calendar-date">{t('Start date')}<input required type="date" min={today} value={selected} onChange={event => {
      const date = event.target.value;
      onSelect(date);
      if (date && date >= today && (date < start || date > localDate(end))) setStart(date);
    }} /></label>
  </>;
}
export default function BookingForm(){
 const app=useApp(),go=useNavigate(),{pathname,search}=useLocation(),direct=pathname==='/booking',step=new URLSearchParams(search).get('step')==='2'?2:1;
 useEffect(()=>{document.querySelector('.app-scroll')?.scrollTo({top:0,behavior:'instant'});},[step]);
 const r=app.workflow.requirements,service=direct?app.service:(r.service||app.service);
 const [error,setError]=useState(''),[sending,setSending]=useState(false);
 const submitted=useRef(false);
 const [savedNotice,setSavedNotice]=useState('');
 const patch=v=>app.setWorkflow(w=>({...w,requirements:{...w.requirements,...v}}));
 const toggle=(key,value)=>patch({[key]:(r[key]||[]).includes(value)?r[key].filter(x=>x!==value):[...(r[key]||[]),value]});
 const tasks=taskOptions[service]||['Daily support','Personal assistance','Household tasks','Errands'];
 function savePreferences(){
   const preferences={ service, tasks:r.tasks||[], mustHaves:r.mustHaves||[], notes:r.notes||'', workType:r.workType,
     roomSetup:r.roomSetup||'', roomNotes:r.roomNotes||'',
     hours:r.hours, budget:r.budget, minBudget:r.minBudget, days:r.days||[] };
   app.setProfile(current=>({...current,bookingPreferences:preferences}));
   setSavedNotice('Household preferences saved.');
 }
 function usePreferences(){
   const preferences=app.profile.bookingPreferences;
   if(!direct)app.setService(preferences.service);
   patch({roomSetup:'',roomNotes:'',...preferences,service:direct?service:preferences.service,tasks:preferences.service===service||!direct?preferences.tasks:[]});
   setSavedNotice('Preferences added to this request.');
 }
 function submit(e){e.preventDefault();setError('');if(step===1){if(Number(r.minBudget||0)>Number(r.budget)){setError('Your maximum budget must be higher than the minimum.');return;}go(pathname+'?step=2');return;}
 if(!r.days?.length){setError('Choose at least one day.');return;}if(!(Date.parse(r.date+'T'+r.time)>Date.now())){setError('Choose a future appointment time.');return;}
 app.setService(service);app.setBookingDraft({...r});
 if(!direct){app.setFilters({service,budget:Number(r.budget),rating:0,nationality:app.filters.nationality,date:r.date,time:r.time,address:r.address,days:r.days,hours:r.hours,minBudget:Number(r.minBudget||0)});go('/helpers');return;}
 const helper=app.workflow.team.find(member=>member.id===app.workflow.selectedHelper?.id)||app.workflow.selectedHelper;
 const selected=helper?.name===app.person?helper:app.workflow.team.find(member=>member.name===app.person);
 if(selected&&(!canDiscoverHelper(selected)||selected.active===false)){setError('This helper is currently unavailable. Choose another helper.');return;}
 if(selected&&!coversServiceArea(selected,r.address)){setError('Choose an address within the helper’s service area.');return;}
 if(selected&&!app.checkAppointment({helperId:selected.id,helper:selected.name},r,selected)){setError('Choose a time within the helper’s availability.');return;}
 const rate=serviceRate(selected,service);
 const price=rate.amount == null ? app.helperPrice : Number(rate.amount)*(rate.unit==='hour'?Number(r.hours):1);
 if(submitted.current)return;submitted.current=true;setSending(true);
 const b={...r,id:uid(),agreementVersion:2,replacementFor:app.workflow.replacementFor||null,helper:app.person,helperId:selected?.id,companyId:selected?.companyId,helperImage:profilePortrait(selected),ownerId:app.profile.id,owner:app.profile.name,service,price,trialRequired:!!r.trial,notes:[r.notes,(r.tasks||[]).join(', '),(r.mustHaves||[]).join(', ')].filter(Boolean).join('\n'),requirements:{...r,service},status:'Requested',createdAt:new Date().toISOString(),history:[{status:'Requested',role:'owner',at:new Date().toISOString()}]};
 app.setBookings(old=>[...old,b]);app.setWorkflow(w=>({...w,selectedBooking:b.id,replacementFor:null}));app.setBookingDraft(null);go('/flow/bookings/'+b.id);
 }
 return <main className={"booking-form booking-step-"+step}><section className="booking-hero"><div><span className="booking-eyebrow">{t(direct?'MADE FOR YOUR HOME':'MAZBOT \u00b7 PERSONAL MATCH')}</span><h1>{t(step===2?'Your place.\nYour pace.':direct?'Your perfect\nhelping hand.':'Let’s find your\nperson.')}</h1><p>{t(direct?'Your request for '+app.person:step===1?'You choose. I’ll help.':'A place. A time. All set.')}</p></div><div className="booking-hero-art"><span className="booking-art-orbit"/><BrandVisual src={step===1?'/assets/05d09.png':'/assets/a362e.png'}/><span className="booking-art-spark">&#10022;</span></div></section><div className="booking-assurance"><span>{t("✦ Tailored to you")}</span><span>{t("Two simple steps")}</span></div><div className="booking-steps"><span className="active">{t("01 · Your needs")}</span><span className={step===2?'active':''}>{t('02 · Where & when')}</span></div><form onSubmit={submit}>
 {step===1?<><section className="booking-card peach"><div className="booking-section-heading"><BrandVisual context={service}/><h2>{t("Your kind of help")}</h2></div><label>{t("Service")}<select value={service} onChange={e=>{patch({service:e.target.value,tasks:[]});app.setService(e.target.value)}} disabled={direct}>{services.map(s=><option key={s} value={s}>{t(s)}</option>)}</select></label>{service==='Nanny'&&<><div className="booking-counter"><span>{t("Children")}</span><button type="button" aria-label={t("Fewer children")} disabled={(r.children||1)<=1} onClick={()=>patch({children:(r.children||1)-1})}>−</button><b>{t(r.children||1)}</b><button type="button" aria-label={t("More children")} onClick={()=>patch({children:(r.children||1)+1})}>+</button></div><p className="booking-label">{t("Ages")}</p><div className="booking-chips">{['0–1','1–2','3–5','6–12'].map(age=><button type="button" key={age} aria-pressed={(r.ages||[]).includes(age)} onClick={()=>toggle('ages',age)}>{age}</button>)}</div></>}</section>
 <section className="booking-card mint"><h2>{t("The little things")}</h2><span className="booking-selection-count">{t((r.tasks||[]).length)}{t(" selected")}</span><div className="booking-chips">{tasks.map(task=><button type="button" key={task} aria-pressed={(r.tasks||[]).includes(task)} onClick={()=>toggle('tasks',task)}>{(r.tasks||[]).includes(task)?'✓ ':''}{t(task)}</button>)}</div></section>
 <section className="booking-card peach"><h2>{t("Your must-haves")}</h2><p>{t("We’ll share these with your helper to confirm.")}</p>{['First aid trained','Speaks English','Non-smoker'].map(v=><label className="booking-toggle" key={v}><span>{t(v)}</span><input type="checkbox" checked={(r.mustHaves||[]).includes(v)} onChange={()=>toggle('mustHaves',v)}/></label>)}</section>
 <section className="booking-card mint"><h2>{t("Work type & budget")}</h2><div className="booking-chips">{['Hourly','Daily','Live-in'].map(v=><button type="button" key={v} aria-pressed={(r.workType||'Daily')===v} onClick={()=>patch(v==='Live-in'?{workType:v}:{workType:v,roomSetup:'',roomNotes:''})}>{t(v)}</button>)}</div><div className="booking-fields"><label>{t("From · EGP / day")}<input type="number" min="0" value={r.minBudget||0} onChange={e=>patch({minBudget:e.target.value})}/></label><label>{t("Up to · EGP / day")}<input required type="number" min="1" value={r.budget} onChange={e=>patch({budget:e.target.value})}/></label></div><p>{t("Daily budget for matching. Agree the final rate with your helper.")}</p></section>
 {r.workType==='Live-in' && <section className="booking-card white" aria-label={t('Room setup')}>
   <label>{t('Room setup')}<select value={r.roomSetup||''} onChange={e=>patch({roomSetup:e.target.value})}>
     <option value="">{t('To confirm')}</option>
     {['Private room available','Room to be arranged'].map(option=><option key={option} value={option}>{t(option)}</option>)}
   </select></label>
   <label>{t('Room details (optional)')}<textarea rows={2} maxLength={300} placeholder={t('Bed, storage or bathroom access')} value={r.roomNotes||''} onChange={e=>patch({roomNotes:e.target.value})}/></label>
 </section>}
 <section className="booking-card peach"><h2>{t("Anything else?")}</h2><textarea aria-label={t("Additional requirements")} rows="3" value={r.notes} placeholder={t("Routines, preferences, little things that matter…")} onChange={e=>patch({notes:e.target.value})}/></section></>:<>
 <section className="booking-card peach booking-location"><h2>{t("Pin your place")}</h2><Suspense fallback={<div className="booking-map-loading">{t("Loading map…")}</div>}><BookingMap value={r.coordinates} onChange={coordinates=>patch({coordinates})}/></Suspense><label>{t("Home address")}<input required minLength="8" value={r.address} placeholder={t("Area, street, building & apartment")} onChange={e=>patch({address:e.target.value})}/></label></section>
 <section className="booking-card white"><h2>{t("Your first day")}</h2><BookingCalendar selected={r.date} onSelect={date=>patch({date})} /></section>
 <section className="booking-card mint"><h2>{t("How long?")}</h2><div className="booking-chips">{['1 week','1 month','3 months','Ongoing'].map(v=><button key={v} type="button" aria-pressed={(r.duration||'1 month')===v} onClick={()=>patch({duration:v})}>{t(v)}</button>)}</div></section>
 <section className="booking-card mint"><h2>{t("Which days?")}</h2><div className="booking-chips booking-days">{['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map((v,i)=><button key={v} type="button" aria-pressed={(r.days||[]).includes(i)} onClick={()=>toggle('days',i)}>{t(v)}</button>)}</div></section>
 <section className="booking-card mint"><div className="booking-section-heading"><BrandVisual context="booking"/><h2>{t("Your daily rhythm")}</h2></div><div className="booking-fields"><label>{t("Starts at")}<input required type="time" value={r.time} onChange={e=>patch({time:e.target.value})}/></label><label>{t("Hours per visit")}<select value={r.hours} onChange={e=>patch({hours:Number(e.target.value)})}>{[2,4,6,8,10,12].map(n=><option key={n} value={n}>{t(n)}{t(" hours")}</option>)}</select></label></div></section>
 <section className="booking-card peach"><label className="booking-toggle"><span><strong>{t("Start with a paid trial")}</strong><small>{t("Meet your helper before committing.")}</small></span><input type="checkbox" checked={!!r.trial} onChange={e=>patch({trial:e.target.checked})}/></label></section><p className="booking-footnote">{t(direct?'Your requirements are included in the booking request.':'Find helpers who match your service, budget and schedule.')}</p></>}
 {step===1&&<details className="booking-card white"><summary>{t("Household preferences")}</summary>
   {app.profile.bookingPreferences&&<button type="button" className="professional-link" onClick={usePreferences}>{t("Use saved preferences")}</button>}
   <button type="button" className="professional-link" onClick={savePreferences}>{t("Save these preferences")}</button>
   {savedNotice&&<p role="status">{t(savedNotice)}</p>}
 </details>}
 {error&&<p role="alert" className="booking-error">{t(error)}</p>}<div className="booking-actions">{step===2&&<button type="button" className="booking-previous" onClick={()=>go(pathname)}><BrandIcon name="back" />{t("Edit needs")}</button>}<button className="booking-next" disabled={sending}>{t(step===1?'Next: location & schedule':direct?'Request booking':'Show matching helpers')} <span aria-hidden="true" data-directional-icon>→</span></button></div></form></main>
}
