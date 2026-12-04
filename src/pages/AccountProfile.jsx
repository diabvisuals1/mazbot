import ProfileEditor from '../components/ProfileEditor.jsx';
﻿import React,{useState} from 'react';
import {useLocation,useNavigate} from 'react-router-dom';
import {useApp} from '../context/ScreenContext.jsx';
import {BrandVisual} from '../components/BrandVisual.jsx';
import HelperPortrait, { BookingHelperPortrait } from '../components/HelperPortrait.jsx';
import {profilePortrait} from '../data/helperPortrait.js';
import {roleNames,services} from '../data/workflow.js';
import {displayLabel} from '../data/display-labels.js';
import {getHelperBookings, helperBookingGroup, verificationState} from '../data/helperDashboard.js';
import { companyTeam } from '../data/companyWorkspace.js';
import '../styles/account-profile.css';
export default function AccountProfile(){const app=useApp();return <Profile key={app.workflow.role}/>}
export function HelperAvailability({ workflow, setWorkflow }) {
 const helperId = workflow.helper.id || 'registered-helper';
 const available = workflow.team.find(member => member.id === helperId)?.active ?? workflow.helper.available ?? true;
 return <button
  type="button"
  className="helper-availability"
  role="switch"
  aria-label="Available for work"
  aria-checked={available}
  onClick={() => setWorkflow(current => ({
   ...current,
   helper: { ...current.helper, available: !available },
   team: current.team.map(member => member.id === helperId ? { ...member, active: !available } : member),
  }))}
 >
  {available ? 'Available for work' : 'Unavailable for work'}
  <span className="helper-availability-knob" aria-hidden="true" />
 </button>;
}

function Profile(){
 const app=useApp(),go=useNavigate(),role=app.workflow.role,owner=role==='owner',company=role==='company',data=owner?app.profile:app.workflow[role];
 const location=useLocation();
 const [tab,setTab]=useState('Overview'),[editing,setEditing]=useState(location.state?.editProfile === true);
 const name=data.name||(company?'Your company':owner?'Your profile':'Your helper profile');
 const bookings=owner||company?app.bookings:getHelperBookings(app.bookings,data);
 const team=company?companyTeam(app.workflow):[];
 const completed=bookings.filter(b=>['Completed','Reviewed'].includes(b.status)).length;
 const stats=owner?[[bookings.length,'Bookings','/schedule'],[app.saved.length,'Saved',null],[app.workflow.orders.length,'Orders','/orders']]:company?[[team.length,'Helpers','/company/helpers'],[bookings.length,'Bookings','/company/bookings'],[completed,'Completed','/company/completion']]:[[bookings.filter(b=>helperBookingGroup(b)==='Requests').length,'Requests','/helper/requests'],[completed,'Completed','/schedule?tab=Completed'],[data.experience||0,'Years','/helper/experience']];
 const actions=owner?[['Find your helper','A little help at home','helper','/services'],['Your schedule','Keep life organised','booking','/schedule'],['Your orders','Little things for home','order','/orders'],['Home assistant','Here to help','assistant','/flow/assistant']]:company?[['Your team','People behind the care','helper','/company/helpers'],['Requests','Find the right assignment','booking','/company/requests'],['Active Services','Follow upcoming and ongoing work','calendar','/company/active'],['Verification',verificationState(data.verification),'document','/company/verification']]:[
  ['Experience & qualifications', 'Skills and work history', 'profile', '/helper/experience'],
  ['Verification', verificationState(data.verification), 'document', '/helper/verification'],
  ['Service rates & availability', 'Pricing and working hours', 'booking', '/helper/rates'],
  ['Ratings & reviews', 'Feedback from house owners', 'helper', '/helper/reviews'],
  ['Earnings', 'Your booking payments', 'payment', '/helper/earnings'],
  ['Documents', 'Manage your uploaded files', 'document', '/helper/documents'],
 ];
 const offered=company?[...new Set(team.flatMap(h=>h.services||[]))]:(data.services||[]);
 return <main className={'account-profile account-profile--'+role}>

 <section className="account-identity"><div className="account-avatar">{role==='helper'?<HelperPortrait photo={profilePortrait(data)} name={name} alt={name}/>:<img src={data.avatar||(company?'/assets/roles-company.svg':'/assets/home-avatar.svg')} alt={name}/>}</div><span className="account-persona">{roleNames[role]}</span><h1>{name}</h1><p>{data.area||'Add your location'} <span>·</span> {owner?'A home, well cared for':company?'Good people. Great care.':'Here to make a difference'}</p><div className="account-stats">{stats.map(([count,label,path])=><button key={label} onClick={()=>path?go(path):app.setModal('favorites')}><strong>{count}</strong><span>{label}</span></button>)}</div><button className="account-edit" onClick={()=>company?go('/company/profile'):setEditing(true)} aria-expanded={editing}>Edit profile <span>↗</span></button></section>
 {role==='helper'&&<div className="account-availability"><HelperAvailability workflow={app.workflow} setWorkflow={app.setWorkflow}/></div>}
 {editing&&<ProfileEditor data={data} role={role} onClose={()=>setEditing(false)}/>}
 <div className="account-tabs" role="tablist" aria-label="Profile sections">{['Overview','About',owner?'Activity':'Services'].map(t=><button role="tab" key={t} id={'account-tab-'+t} aria-selected={tab===t} aria-controls="account-panel" tabIndex={tab===t?0:-1} onKeyDown={e=>{const tabs=['Overview','About',owner?'Activity':'Services'];let next=tabs.indexOf(t);if(e.key==='ArrowRight')next=(next+1)%3;else if(e.key==='ArrowLeft')next=(next+2)%3;else if(e.key==='Home')next=0;else if(e.key==='End')next=2;else return;e.preventDefault();setTab(tabs[next]);document.getElementById('account-tab-'+tabs[next])?.focus()}} onClick={()=>setTab(t)}>{t}</button>)}</div>
 <section className="account-panel" role="tabpanel" id="account-panel" aria-labelledby={'account-tab-'+tab}>
 {tab==='Overview'?<div className="account-action-grid">{actions.map(([title,caption,visual,path])=><button key={path} onClick={()=>go(path)}><BrandVisual context={visual}/><span className="account-action-arrow">↗</span><strong>{title}</strong><small>{caption}</small></button>)}</div>:tab==='About'?<div className="account-about"><h2>{company?'Our story':'A little about me'}</h2><p>{data.bio||'Your story belongs here. Add a short introduction to make this space your own.'}</p><dl><div><dt>{company?'Service Areas':'Location'}</dt><dd>{data.area||'Not added'}</dd>{company&&<div><dt>Business Registration</dt><dd>{data.registration||'Not added'}</dd></div>}</div><div><dt>Email</dt><dd>{data.email||'Not added'}</dd></div><div><dt>Phone</dt><dd>{data.phone||app.workflow.phone||'Not added'}</dd></div>{!owner&&<div><dt>Verification</dt><dd>{displayLabel(data.verification)||'Not submitted'}</dd></div>}</dl><button className="account-text-action" onClick={()=>company?go('/company/profile'):setEditing(true)}>Edit your details →</button></div>:owner?<div className="account-activity">{bookings.length?bookings.slice(-5).reverse().map(b=><button key={b.id} onClick={()=>go('/flow/bookings/'+b.id)}>{b.helper ? <BookingHelperPortrait booking={b} className="account-activity-portrait"/> : <BrandVisual context={b.service}/>}<span><strong>{b.service}</strong><small>{b.helper} · {b.date}</small></span><b>{b.status}</b></button>):<div className="account-empty"><BrandVisual context="booking"/><h2>Your next chapter starts here.</h2><p>Your bookings will appear in this space.</p><button className="account-edit" onClick={()=>go('/services')}>Find a helper →</button></div>}</div>:<div className="account-services">{offered.length?offered.map(s=><div key={s}><BrandVisual context={s}/><strong>{s}</strong></div>):<p>Add {company?'helpers to your team':'your skills'} to see your services here.</p>}<button className="account-text-action" onClick={()=>company?go('/company/helpers'):setEditing(true)}>{company?'Manage your team':'Edit your services'} →</button></div>}
 </section><div className="account-footer-links"><button onClick={()=>go('/flow/support')}>Help & support <span>↗</span></button><button onClick={()=>go('/roles')}>Switch account type <span>↗</span></button><button type="button" className="account-logout" onClick={app.logout}>Log out<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4M9 12h12m-4-4 4 4-4 4"/></svg></button></div>
 </main>
}
