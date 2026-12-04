import React, { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useApp } from '../context/ScreenContext.jsx';
import { companyDocumentSlots, hasIdentityDocuments } from '../data/companyRegistration.js';
import { companyId, companyTeam, memberAvailability } from '../data/companyWorkspace.js';
import { isAssignedHelper, registeredHelperId, serviceRate, verificationState } from '../data/helperDashboard.js';
import { profilePortrait } from '../data/helperPortrait.js';
import HelperPortrait from '../components/HelperPortrait.jsx';
import { services } from '../data/workflow.js';
import { money, Select, Textarea } from './FlowControls.jsx';
import { CompanyAction, CompanyChips, CompanyDialog, CompanyDocument, CompanyEmpty, CompanyIcon, CompanyPage, CompanyPill, teamArt } from './CompanyControls.jsx';
import CompanyRegistration from './CompanyRegistration.jsx';

const statuses = ['All','Available','Booked','Inactive'];
const tones = { Available:'mint', Booked:'peach', Inactive:'cream' };

const bookingsFor = (member, bookings) => bookings.filter(booking=>isAssignedHelper(booking,member));
const storedVerification = (workflow,member) => member.id===registeredHelperId?workflow.helper.verification:member.verification;

export function CompanyHelperCard({ member, bookings, status, selected, onClick }) {
  const linked=bookingsFor(member,bookings);
  const reviews=linked.filter(booking=>booking.review);
  const rating=reviews.length ? (reviews.reduce((total,booking)=>total+Number(booking.review.rating),0)/reviews.length).toFixed(1) : Number(member.rating)>0?member.rating:null;
  const Tag=onClick?'button':Link;
  return <Tag className={'company-helper-card '+(tones[status]||'mint')}
    {...(onClick?{type:'button',onClick,'aria-pressed':selected}:{to:`/company/helpers/${member.id}`})}>
    <HelperPortrait name={member.name} photo={profilePortrait(member)}/>
    <span className="company-helper-copy"><span className="company-helper-line"><strong>{member.name}</strong>{status&&<CompanyPill tone={tones[status]}>{status}</CompanyPill>}</span>
      <small className="company-helper-services"><CompanyIcon name="person"/><span>{member.services?.join(' · ')||'Services to confirm'}</span></small>
      <small>{rating&&<b>★ {rating}{reviews.length?` (${reviews.length})`:''}</b>}{onClick&&member.experience!=null?<span>{member.experience} years’ experience</span>:<span><CompanyIcon name="calendar"/>{linked.length} {linked.length===1?'booking':'bookings'}</span>}</small></span>
    <span className="company-round-arrow"><CompanyIcon name={selected?'check':'arrow'}/></span>
  </Tag>;
}

function MyHelpers() {
  const app=useApp(),[params,setParams]=useSearchParams();
  const [query,setQuery]=useState(''),[service,setService]=useState(''),[filters,setFilters]=useState(false);
  const members=companyTeam(app.workflow);
  const roster=members.map(member=>({member,status:memberAvailability(member,app.bookings)}));
  const counts=Object.fromEntries(statuses.map(status=>[status,status==='All'?members.length:roster.filter(row=>row.status===status).length]));
  const draft=app.workflow.companyDrafts?.new;
  const filter=statuses.find(status=>status.toLowerCase()===params.get('status'))||'All';
  const setFilter=status=>setParams(status==='All'?{}:{status:status.toLowerCase()},{replace:true});
  const searchable=query.trim().toLowerCase();
  const visible=roster.filter(({member,status})=>(filter==='All'||status===filter)&&(!service||member.services?.includes(service))&&
    [member.name,member.role,member.employmentType,...(member.services||[])].some(value=>value?.toLowerCase().includes(searchable)));
  return <CompanyPage className="company-team-page">
    <section className="company-team-summary" aria-label="Team overview">
      <div><strong>{counts.All}</strong><small>Total Helpers</small></div>
      <div className="company-team-summary-counts">{statuses.slice(1).map(status=><button key={status} type="button" className={tones[status]} onClick={()=>setFilter(status)}><strong>{counts[status]}</strong><small>{status}</small></button>)}</div>
      <img src={teamArt} alt=""/>
    </section>
    <div className="company-search-row"><label><CompanyIcon name="search"/><input type="search" aria-label="Search by name, service, or role" placeholder="Search by name, service, or role" value={query} onChange={event=>setQuery(event.target.value)}/></label>
      <button className="company-icon-box" type="button" aria-label="Filter helpers" aria-expanded={filters} onClick={()=>setFilters(true)}><CompanyIcon name="filter"/></button></div>
    <CompanyChips label="Helper status" options={statuses.map(status=>[status,`${status} (${counts[status]})`])} value={filter} onSelect={setFilter}/>
    {filters&&<CompanyDialog title="Filter Helpers" onClose={()=>setFilters(false)} sheet><Select label="Service" value={service} onChange={event=>setService(event.target.value)}><option value="">All services</option>{services.map(item=><option key={item}>{item}</option>)}</Select><CompanyAction onClick={()=>setFilters(false)}>Show Helpers</CompanyAction></CompanyDialog>}
    {visible.length ? <div className="company-stack">{visible.map(({member,status})=><CompanyHelperCard key={member.id} member={member} status={status} bookings={app.bookings}/>)}</div>:
      <CompanyEmpty title={!members.length?'Add your first helper':searchable||service?'No matching helpers':`No ${filter.toLowerCase()} helpers`} detail={!members.length?'Your team will appear here.':searchable||service?'Try a different search or service.':undefined} art={teamArt}/>}
    <CompanyAction to="/company/helpers/new/personal">{draft?.companyId===companyId(app.workflow)?'Resume Helper Draft':'Add New Helper'} <CompanyIcon name="add"/></CompanyAction>
  </CompanyPage>;
}

function HelperDetails({ member }) {
  const app=useApp(),go=useNavigate();
  const [confirm,setConfirm]=useState(false);
  const linked=bookingsFor(member,app.bookings);
  const status=memberAvailability(member,app.bookings);
  const verified=verificationState(storedVerification(app.workflow,member));
  const active=member.active!==false;
  const grouped=[
    ['Personal Information',[member.location,member.phone,member.nationality,(member.languages||[]).join(', ')].filter(Boolean).join(' · ')],
    ['Professional Information',[member.qualifications,member.workHistory,member.certifications,Array.isArray(member.skills)?member.skills.join(', '):member.skills].filter(Boolean).join(' · ')],
    ['Work Details',[member.employmentType,member.livingArrangement,(member.serviceTypes||[]).join(', '),member.responsibilities].filter(Boolean).join(' · ')],
    ['Availability',member.workWindow?`${member.workWindow.start} – ${member.workWindow.end}${member.availabilityType==='dates'?` · ${member.availableDates?.length||0} specific dates`:''}`:''],
    ['Pricing & Location',[member.services?.map(service=>{const rate=serviceRate(member,service);return `${service} ${money(rate.amount)} / ${rate.unit}`;}).join(' · '),member.serviceAreas?.join(', ')].filter(Boolean).join(' · ')],
  ];
  function setAvailability() {
    app.setWorkflow(current=>({...current,team:current.team.map(record=>record.id===member.id?{...record,active:!active}:record),
      helper:member.id===registeredHelperId?{...current.helper,available:!active}:current.helper}));
    setConfirm(false);
  }
  return <CompanyPage>
    <section className="company-review-identity"><HelperPortrait name={member.name} photo={profilePortrait(member)}/><h2>{member.name}</h2>
      <p>{member.services?.join(' · ')}</p><p>{[member.location,member.experience!=null?`${member.experience} years’ experience`:null].filter(Boolean).join(' · ')}</p>
      <div className="company-pill-row"><CompanyPill tone={tones[status]}>{status}</CompanyPill><CompanyPill tone={verified==='Verified'?'mint':'peach'}>{verified}</CompanyPill></div></section>
    <div className="company-detail-actions"><CompanyAction to={`/company/helpers/${member.id}/edit`}>Edit Profile</CompanyAction><CompanyAction secondary to={`/company/helpers/${member.id}/verification`}>Review Documents</CompanyAction></div>
    {grouped.map(([title,copy],index)=><details className="company-form-card company-detail" key={title}><summary>{title}</summary><p>{copy||'No information added.'}</p><Link to={`/company/helpers/${member.id}/edit?step=${['personal','professional','work','availability','pricing'][index]}`} className="company-text-link">Edit {title}</Link></details>)}
    <details className="company-form-card company-detail"><summary>Booking History · {linked.length}</summary>
      {linked.length?linked.map(booking=><Link className="company-history-link" key={booking.id} to={'/flow/bookings/'+booking.id}>{booking.service}<small>{booking.date} · {booking.status}</small></Link>):<p>No assigned bookings.</p>}
      <CompanyAction secondary to={'/company/bookings?helper='+encodeURIComponent(member.id)}>View Assigned Bookings</CompanyAction></details>
    <CompanyAction secondary to={'/company/capacity?helper='+encodeURIComponent(member.id)}>View Working Hours & Capacity</CompanyAction>
    <details className="company-form-card company-detail"><summary>Ratings & Reviews</summary>{linked.some(booking=>booking.review)?linked.filter(booking=>booking.review).map(booking=><p key={booking.id}>★ {booking.review.rating} · {booking.review.text}</p>):<p>No reviews yet.</p>}</details>
    <CompanyAction secondary onClick={()=>{app.setWorkflow(current=>({...current,role:'helper',helperPreviewId:member.id===registeredHelperId?null:member.id}));go('/helper/home');}}>Preview Helper Workspace</CompanyAction>
    <CompanyAction secondary onClick={()=>active?setConfirm(true):setAvailability()}>{active?'Deactivate Helper':'Activate Helper'}</CompanyAction>
    {confirm&&<CompanyDialog title="Deactivate Helper?" onClose={()=>setConfirm(false)}><p>{member.name} will stop appearing in new matches. Existing bookings stay assigned.</p><CompanyAction onClick={setAvailability}>Deactivate Helper</CompanyAction></CompanyDialog>}
  </CompanyPage>;
}

function HelperVerification({ member }) {
  const app=useApp();
  const [review,setReview]=useState(''), [note,setNote]=useState('');
  const [publishedNow,setPublishedNow]=useState(false);
  const state=verificationState(storedVerification(app.workflow,member));
  const isRegistered=member.id===registeredHelperId;
  const canReview=hasIdentityDocuments(member)||(isRegistered && app.workflow.helper.documents?.length>0);
  const portalDocs=companyDocumentSlots.filter(([key])=>member.companyDocuments?.[key]);
  const isPublished=member.published??(!member.companyId&&state==='Verified');

  function save(verification, published = false) {
    const verificationUpdatedAt=new Date().toISOString();
    const change={verification,published,verificationUpdatedAt,verificationNote:note.trim()};
    app.setWorkflow(current=>({...current,
      team:current.team.map(record=>record.id===member.id?{...record,...change}:record),
      helper:isRegistered?{...current.helper,verification,verificationUpdatedAt,verificationNote:note.trim()}:current.helper}));
    setPublishedNow(published);
    if(!published) app.setToast('Verification updated.');
    setReview('');setNote('');
  }
  if(publishedNow && isPublished) return <CompanyPage>
    <CompanyEmpty title="Helper added successfully!" detail="Published for house owners." art="/assets/265f7.png"
      to={`/company/helpers/${member.id}`} action="View Helper Profile"/>
    <CompanyAction secondary to="/company/helpers">Back to My Helpers</CompanyAction>
  </CompanyPage>;
  return <CompanyPage>
    <section className="company-form-card mint"><CompanyPill tone="mint">{state}</CompanyPill><h2>{member.name}</h2>
      <p>{isPublished?'Published for house owners.':'Profile visibility is limited to your team.'}</p>{member.verificationNote&&<p>{member.verificationNote}</p>}</section>
    {portalDocs.map(([key,label,required])=><CompanyDocument key={key} label={label} required={required} file={member.companyDocuments[key]} readOnly/>)}
    {isRegistered&&Object.entries(app.workflow.helper.documentSlots||{}).map(([key,file])=><CompanyDocument key={key} label={key==='identity'?'Identity Document':key==='certificate'?'Professional Certificate':'Supporting Document'} file={file} readOnly/>)}
    {!portalDocs.length&&!(isRegistered&&app.workflow.helper.documents?.length)&&<p className="company-note">No documents saved for this helper yet.</p>}
    {canReview&&state!=='Verified'&&<CompanyAction onClick={()=>setReview('Verified')}>Mark Verified</CompanyAction>}
    {canReview&&<div className="company-detail-actions"><CompanyAction secondary onClick={()=>setReview('Additional information required')}>Request Information</CompanyAction><CompanyAction secondary onClick={()=>setReview('Verification unsuccessful')}>Record Unsuccessful Review</CompanyAction></div>}
    {state==='Verified'&&!isPublished&&<CompanyAction onClick={()=>setReview('publish')}>Publish Helper</CompanyAction>}
    <CompanyAction secondary to={`/company/helpers/${member.id}/edit?step=documents`}>Manage Documents</CompanyAction>
    {review&&<CompanyDialog title={review==='publish'?'Publish Helper?':review} onClose={()=>setReview('')}><form onSubmit={event=>{event.preventDefault(); save(review==='publish'?'Verified':review,review==='publish');}}>
      <p>{review==='publish'?'This verified profile will appear in house owner searches.':'This decision is recorded in this workspace.'}</p>
      {review!=='publish'&&<Textarea label="Review notes" value={note} onChange={event=>setNote(event.target.value)} required={review!=='Verified'}/>}
      <CompanyAction type="submit">{review==='publish'?'Publish Profile':'Confirm Review'}</CompanyAction></form></CompanyDialog>}
  </CompanyPage>;
}

export default function CompanyTeam({ page }) {
  const app=useApp(),{search}=useLocation();
  const [, , ,id, action]=page.split('/');
  const members=companyTeam(app.workflow);
  if(!id)return <MyHelpers/>;
  if(id==='new'){
    if(action==='submitted'){
      const member=members.find(item=>item.id===new URLSearchParams(search).get('id'));
      if(!member)return <Navigate to="/company/helpers" replace/>;
      return <CompanyPage><CompanyEmpty title="Profile submitted!" detail={`${member.name} is in your team and ready for a document review.`} art="/assets/265f7.png" to={`/company/helpers/${member.id}`} action="View Helper Profile"/><CompanyAction secondary to="/company/helpers">Back to My Helpers</CompanyAction></CompanyPage>;
    }
    return <CompanyRegistration stepKey={action}/>;
  }
  const member=members.find(item=>String(item.id)===id);
  if(!member)return <Navigate to="/company/helpers" replace/>;
  if(action==='edit')return <CompanyRegistration member={member}/>;
  if(action==='verification')return <HelperVerification member={member}/>;
  return <HelperDetails member={member}/>;
}
