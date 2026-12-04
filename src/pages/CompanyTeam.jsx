import { matchesLocalized, t } from "../data/messages.js";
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
    <span className="company-helper-copy"><span className="company-helper-line"><strong>{t(member.name)}</strong>{status&&<CompanyPill tone={tones[status]}>{t(status)}</CompanyPill>}</span>
      <small className="company-helper-services"><CompanyIcon name="person"/><span>{t(member.services?.join(' · ')||'Services to confirm')}</span></small>
      <small>{rating&&<b>★ {t(rating)}{t(reviews.length?` (${reviews.length})`:'')}</b>}{onClick&&member.experience!=null?<span>{t(member.experience)}{t(" years’ experience")}</span>:<span><CompanyIcon name="calendar"/>{t(linked.length)} {t(linked.length===1?'booking':'bookings')}</span>}</small></span>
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
    [member.name,member.role,member.employmentType,...(member.services||[])].some(value=>matchesLocalized(searchable, value)));
  return <CompanyPage className="company-team-page">
    <section className="company-team-summary" aria-label={t("Team overview")}>
      <div><strong>{t(counts.All)}</strong><small>{t("Total Helpers")}</small></div>
      <div className="company-team-summary-counts">{statuses.slice(1).map(status=><button key={status} type="button" className={tones[status]} onClick={()=>setFilter(status)}><strong>{t(counts[status])}</strong><small>{t(status)}</small></button>)}</div>
      <img src={teamArt} alt=""/>
    </section>
    <div className="company-search-row"><label><CompanyIcon name="search"/><input type="search" aria-label={t("Search by name, service, or role")} placeholder={t("Search by name, service, or role")} value={query} onChange={event=>setQuery(event.target.value)}/></label>
      <button className="company-icon-box" type="button" aria-label={t("Filter helpers")} aria-expanded={filters} onClick={()=>setFilters(true)}><CompanyIcon name="filter"/></button></div>
    <CompanyChips label={t("Helper status")} options={statuses.map(status=>[status,`${status} (${counts[status]})`])} value={filter} onSelect={setFilter}/>
    {filters&&<CompanyDialog title={t("Filter Helpers")} onClose={()=>setFilters(false)} sheet><Select label={t("Service")} value={service} onChange={event=>setService(event.target.value)}><option value="">{t("All services")}</option>{services.map(item=><option key={item} value={item}>{t(item)}</option>)}</Select><CompanyAction onClick={()=>setFilters(false)}>{t("Show Helpers")}</CompanyAction></CompanyDialog>}
    {visible.length ? <div className="company-stack">{visible.map(({member,status})=><CompanyHelperCard key={member.id} member={member} status={status} bookings={app.bookings}/>)}</div>:
      <CompanyEmpty title={t(!members.length?'Add your first helper':searchable||service?'No matching helpers':`No ${filter.toLowerCase()} helpers`)} detail={!members.length?'Your team will appear here.':searchable||service?'Try a different search or service.':undefined} art={teamArt}/>}
    <CompanyAction to="/company/helpers/new/personal">{t(draft?.companyId===companyId(app.workflow)?'Resume Helper Draft':'Add New Helper')} <CompanyIcon name="add"/></CompanyAction>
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
    <section className="company-review-identity"><HelperPortrait name={member.name} photo={profilePortrait(member)}/><h2>{t(member.name)}</h2>
      <p>{t(member.services?.join(' · '))}</p><p>{t([member.location,member.experience!=null?`${member.experience} years’ experience`:null].filter(Boolean).join(' · '))}</p>
      <div className="company-pill-row"><CompanyPill tone={tones[status]}>{t(status)}</CompanyPill><CompanyPill tone={verified==='Verified'?'mint':'peach'}>{verified}</CompanyPill></div></section>
    <div className="company-detail-actions"><CompanyAction to={`/company/helpers/${member.id}/edit`}>{t("Edit Profile")}</CompanyAction><CompanyAction secondary to={`/company/helpers/${member.id}/verification`}>{t("Review Documents")}</CompanyAction></div>
    {grouped.map(([title,copy],index)=><details className="company-form-card company-detail" key={title}><summary>{t(title)}</summary><p>{t(copy||'No information added.')}</p><Link to={`/company/helpers/${member.id}/edit?step=${['personal','professional','work','availability','pricing'][index]}`} className="company-text-link">{t("Edit ")}{t(title)}</Link></details>)}
    <details className="company-form-card company-detail"><summary>{t("Booking History · ")}{t(linked.length)}</summary>
      {t(linked.length?linked.map(booking=><Link className="company-history-link" key={booking.id} to={'/flow/bookings/'+booking.id}>{t(booking.service)}<small>{t(booking.date)} · {t(booking.status)}</small></Link>):<p>{t("No assigned bookings.")}</p>)}
      <CompanyAction secondary to={'/company/bookings?helper='+encodeURIComponent(member.id)}>{t("View Assigned Bookings")}</CompanyAction></details>
    <CompanyAction secondary to={'/company/capacity?helper='+encodeURIComponent(member.id)}>{t("View Working Hours & Capacity")}</CompanyAction>
    <details className="company-form-card company-detail"><summary>{t("Ratings & Reviews")}</summary>{t(linked.some(booking=>booking.review)?linked.filter(booking=>booking.review).map(booking=><p key={booking.id}>★ {t(booking.review.rating)} · {t(booking.review.text)}</p>):<p>{t("No reviews yet.")}</p>)}</details>
    <CompanyAction secondary onClick={()=>{app.setWorkflow(current=>({...current,role:'helper',helperPreviewId:member.id===registeredHelperId?null:member.id}));go('/helper/home');}}>{t("Preview Helper Workspace")}</CompanyAction>
    <CompanyAction secondary onClick={()=>active?setConfirm(true):setAvailability()}>{t(active?'Deactivate Helper':'Activate Helper')}</CompanyAction>
    {confirm&&<CompanyDialog title={t("Deactivate Helper?")} onClose={()=>setConfirm(false)}><p>{t(member.name)}{t(" will stop appearing in new matches. Existing bookings stay assigned.")}</p><CompanyAction onClick={setAvailability}>{t("Deactivate Helper")}</CompanyAction></CompanyDialog>}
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
    <CompanyEmpty title={t("Helper added successfully!")} detail="Published for house owners." art="/assets/265f7.png"
      to={`/company/helpers/${member.id}`} action="View Helper Profile"/>
    <CompanyAction secondary to="/company/helpers">{t("Back to My Helpers")}</CompanyAction>
  </CompanyPage>;
  return <CompanyPage>
    <section className="company-form-card mint"><CompanyPill tone="mint">{t(state)}</CompanyPill><h2>{t(member.name)}</h2>
      <p>{t(isPublished?'Published for house owners.':'Profile visibility is limited to your team.')}</p>{member.verificationNote&&<p>{t(member.verificationNote)}</p>}</section>
    {portalDocs.map(([key,label,required])=><CompanyDocument key={key} label={t(label)} required={required} file={member.companyDocuments[key]} readOnly/>)}
    {t(isRegistered&&Object.entries(app.workflow.helper.documentSlots||{}).map(([key,file])=><CompanyDocument key={key} label={t(key==='identity'?'Identity Document':key==='certificate'?'Professional Certificate':'Supporting Document')} file={file} readOnly/>))}
    {!portalDocs.length&&!(isRegistered&&app.workflow.helper.documents?.length)&&<p className="company-note">{t("No documents saved for this helper yet.")}</p>}
    {canReview&&state!=='Verified'&&<CompanyAction onClick={()=>setReview('Verified')}>{t("Mark Verified")}</CompanyAction>}
    {canReview&&<div className="company-detail-actions"><CompanyAction secondary onClick={()=>setReview('Additional information required')}>{t("Request Information")}</CompanyAction><CompanyAction secondary onClick={()=>setReview('Verification unsuccessful')}>{t("Record Unsuccessful Review")}</CompanyAction></div>}
    {state==='Verified'&&!isPublished&&<CompanyAction onClick={()=>setReview('publish')}>{t("Publish Helper")}</CompanyAction>}
    <CompanyAction secondary to={`/company/helpers/${member.id}/edit?step=documents`}>{t("Manage Documents")}</CompanyAction>
    {review&&<CompanyDialog title={t(review==='publish'?'Publish Helper?':review)} onClose={()=>setReview('')}><form onSubmit={event=>{event.preventDefault(); save(review==='publish'?'Verified':review,review==='publish');}}>
      <p>{t(review==='publish'?'This verified profile will appear in house owner searches.':'This decision is recorded in this workspace.')}</p>
      {review!=='publish'&&<Textarea label={t("Review notes")} value={note} onChange={event=>setNote(event.target.value)} required={review!=='Verified'}/>}
      <CompanyAction type="submit">{t(review==='publish'?'Publish Profile':'Confirm Review')}</CompanyAction></form></CompanyDialog>}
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
      return <CompanyPage><CompanyEmpty title={t("Profile submitted!")} detail={`${member.name} is in your team and ready for a document review.`} art="/assets/265f7.png" to={`/company/helpers/${member.id}`} action="View Helper Profile"/><CompanyAction secondary to="/company/helpers">{t("Back to My Helpers")}</CompanyAction></CompanyPage>;
    }
    return <CompanyRegistration stepKey={action}/>;
  }
  const member=members.find(item=>String(item.id)===id);
  if(!member)return <Navigate to="/company/helpers" replace/>;
  if(action==='edit')return <CompanyRegistration member={member}/>;
  if(action==='verification')return <HelperVerification member={member}/>;
  return <HelperDetails member={member}/>;
}
