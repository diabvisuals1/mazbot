import { matchesLocalized, t } from "../data/messages.js";
import React, { useRef, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { useApp } from '../context/ScreenContext.jsx';
import { localDate, services, uid } from '../data/workflow.js';
import { companyId } from '../data/companyWorkspace.js';
import { companyDocumentSlots, companyRegistrationSteps, newHelperDraft, registrationError, saveCompanyMember } from '../data/companyRegistration.js';
import { BrandVisual } from '../components/BrandVisual.jsx';
import HelperPortrait from '../components/HelperPortrait.jsx';
import { profilePortrait } from '../data/helperPortrait.js';
import { registeredHelperId } from '../data/helperDashboard.js';
import { Input, Select, Textarea } from './FlowControls.jsx';
import { CompanyAction, CompanyChips, CompanyDocument, CompanyIcon, CompanyPage, CompanyPhoto, CompanyPill, profileArt } from './CompanyControls.jsx';

const weekdays = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const languages = ['Arabic','English','French','German','Italian','Russian','Swahili'];
const areas = ['Cairo','New Cairo','Nasr City','Maadi','Heliopolis','Giza','Sheikh Zayed','October City','Zamalek'];
const commonSkills = ['Childcare','First aid','Cooking','Cleaning','Organization'];
const toggle = (list,value) => list.includes(value) ? list.filter(item=>item!==value) : [...list,value];

function Personal({ draft, change, field }) {
  return <>
    <section className="company-personal-art"><CompanyPhoto value={draft.image} onChange={image=>change({image})}/><img src={profileArt} alt="" /></section>
    <Input label={t("Full Name")} {...field('name')} autoComplete="off" placeholder={t("Enter full name")} maxLength={80} />
    <Input label={t("Date of Birth")} type="date" {...field('dateOfBirth')} max={localDate()} />
    <Input label={t("Phone Number")} type="tel" {...field('phone')} placeholder={t("Enter phone number")} maxLength={24} />
    <Input label={t("Nationality")} {...field('nationality')} placeholder={t("Enter nationality")} maxLength={55} />
    <Input label={t("Address / Area")} {...field('location')} placeholder={t("Enter address / area")} list="company-personal-areas" maxLength={100} />
    <datalist id="company-personal-areas">{areas.map(area=><option key={area} value={area}/>)}</datalist>
    <h3>{t("Languages")}</h3><CompanyChips label={t("Languages")} options={languages} value={draft.languages} onSelect={language=>change({languages:toggle(draft.languages,language)})}/>
  </>;
}

function Professional({ draft, change, field }) {
  const [custom,setCustom] = useState('');
  const suggested = [...new Set([...draft.services, ...commonSkills, ...draft.skills])];
  function addSkill() {
    const skill=custom.trim();
    if(skill && !draft.skills.some(existing=>existing.toLowerCase()===skill.toLowerCase())) change({skills:[...draft.skills,skill]});
    setCustom('');
  }
  return <>
    <h3>{t("Job Categories")}</h3><div className="company-service-choices">{services.map(service=><button key={service} type="button" aria-pressed={draft.services.includes(service)} onClick={()=>change({services:toggle(draft.services,service)})}><BrandVisual context={service}/>{t(service)}</button>)}</div>
    <Input label={t("Years of Experience")} type="number" min="0" max="60" {...field('experience')}/>
    <h3>{t("Skills")}</h3><CompanyChips label={t("Skills")} options={suggested} value={draft.skills} onSelect={skill=>change({skills:toggle(draft.skills,skill)})}/>
    <div className="company-field-row"><Input label={t("Add a skill")} value={custom} maxLength={50} onChange={event=>setCustom(event.target.value)} onKeyDown={event=>{if(event.key==='Enter'){event.preventDefault();addSkill();}}}/><CompanyAction secondary disabled={!custom.trim()} onClick={addSkill}>{t("Add Skill ")}<CompanyIcon name="add"/></CompanyAction></div>
    <Textarea label={t("Qualifications / Education")} {...field('qualifications')} maxLength={600}/>
    <Textarea label={t("Previous Work Experience")} {...field('workHistory')} maxLength={600}/>
    <Input label={t("Certifications (optional)")} {...field('certifications')} maxLength={120}/>
  </>;
}

function Work({ draft, change, field }) {
  return <>
    <h3>{t("Employment Type")}</h3><CompanyChips label={t("Employment Type")} options={['Full-time','Part-time']} value={draft.employmentType} onSelect={employmentType=>change({employmentType})}/>
    <h3>{t("Living Arrangement")}</h3><CompanyChips label={t("Living Arrangement")} options={['Live-in','Live-out']} value={draft.livingArrangement} onSelect={livingArrangement=>change({livingArrangement})}/>
    <h3>{t("Service Type")}</h3><CompanyChips label={t("Service Type")} options={['One-time','Regular','Monthly','Long-term']} value={draft.serviceTypes} onSelect={type=>change({serviceTypes:toggle(draft.serviceTypes,type)})}/>
    <h3>{t("Work Preferences")}</h3>{['Can work with children','Can work with elderly people','Can work with pets','Can work overnight'].map(option=><label className="company-check" key={option}><input type="checkbox" checked={draft.preferences.includes(option)} onChange={()=>change({preferences:toggle(draft.preferences,option)})}/><span>{option}</span></label>)}
    <Textarea label={t("Additional responsibilities")} {...field('responsibilities')} maxLength={600}/>
  </>;
}

function Availability({ draft, change }) {
  const [date,setDate]=useState('');
  return <>
    <h3>{t("Availability Type")}</h3><div className="company-option-group">{[['weekly','Weekly Schedule','Repeat every week'],['dates','Specific Dates','Choose available dates']].map(([key,title,detail])=><button key={key} type="button" aria-pressed={draft.availabilityType===key} onClick={()=>change({availabilityType:key})}><CompanyIcon name="calendar"/><span><strong>{t(title)}</strong><small>{t(detail)}</small></span></button>)}</div>
    {draft.availabilityType==='weekly' ? <><h3>{t("Available Days")}</h3><CompanyChips label={t("Available Days")} options={weekdays.map((day,index)=>[index,day])} value={draft.days} onSelect={day=>change({days:toggle(draft.days,day)})}/></> :
      <><div className="company-field-row"><Input label={t("Available date")} type="date" min={localDate()} value={date} onChange={event=>setDate(event.target.value)}/><CompanyAction secondary disabled={!date||date<localDate()||draft.availableDates.includes(date)} onClick={()=>{change({availableDates:[...draft.availableDates,date].sort()});setDate('');}}>{t("Add Date")}</CompanyAction></div><div className="company-chips">{draft.availableDates.map(value=><button type="button" key={value} aria-label={t('Remove '+value)} onClick={()=>change({availableDates:toggle(draft.availableDates,value)})}>{t(value)} ×</button>)}</div></>}
    <h3>{t("Working Hours")}</h3><div className="company-field-row equal">{[['start','From'],['end','To']].map(([key,label])=><Input key={key} label={t(label)} type="time" value={draft.workWindow[key]} onChange={event=>change({workWindow:{...draft.workWindow,[key]:event.target.value}})}/>)}</div>
  </>;
}

function Pricing({ draft, change }) {
  const [query,setQuery]=useState('');
  const matching=areas.filter(area=>matchesLocalized(query, area));
  function rate(service, value) { change({serviceRates:{...draft.serviceRates,[service]:{amount:'',unit:'day',...draft.serviceRates[service],...value}}}); }
  return <>
    <h3>{t("Service Rates")}</h3>{draft.services.map(service=><section className="company-form-card" key={service}><h4>{t(service)}</h4><div className="company-field-row equal"><Input label={t(service+' rate (EGP)')} type="number" min="0.01" step="0.01" value={draft.serviceRates[service]?.amount??''} onChange={event=>rate(service,{amount:event.target.value})}/><Select label={t("Rate unit")} value={draft.serviceRates[service]?.unit||'day'} onChange={event=>rate(service,{unit:event.target.value})}><option value="hour">{t("Per hour")}</option><option value="day">{t("Per day")}</option><option disabled value="month">{t("Per month")}</option></Select></div></section>)}
    <p className="company-note">{t("Bookings use hourly or daily rates.")}</p>
    <h3>{t("Service Areas")}</h3><Input label={t("Search cities / areas")} type="search" value={query} onChange={event=>setQuery(event.target.value)}/>
    <CompanyChips label={t("Service Areas")} options={[...new Set([...draft.serviceAreas,...matching])]} value={draft.serviceAreas} onSelect={area=>change({serviceAreas:toggle(draft.serviceAreas,area)})}/>
    {query.trim()&&!matching.length&&!draft.serviceAreas.includes(query.trim())&&<CompanyAction secondary onClick={()=>{change({serviceAreas:[...draft.serviceAreas,query.trim()]});setQuery('');}}>{t("Add ")}{t(query.trim())}</CompanyAction>}
    <label className="company-check"><input type="checkbox" role="switch" checked={!!draft.transportation} onChange={event=>change({transportation:event.target.checked})}/><span>{t("Transportation available")}</span></label>
  </>;
}

function Documents({ draft, change, requireDocuments }) {
  return <><p className="company-note">{t("Files are saved on this device for verification review.")}</p>{companyDocumentSlots.map(([key,label,required])=>
    <CompanyDocument key={key} label={t(label)} required={requireDocuments&&required} file={draft.companyDocuments[key]} onChange={file=>change({companyDocuments:{...draft.companyDocuments,[key]:file}})}/>)}</>;
}

const stepContent = [Personal,Professional,Work,Availability,Pricing,Documents];
const icons = ['person','team','jobs','calendar','pin','requests'];

export default function CompanyRegistration({ member, stepKey }) {
  const app=useApp(), go=useNavigate(), {search}=useLocation(), reduced=useReducedMotion();
  const [draftId]=useState(uid), [error,setError]=useState('');
  const submitted=useRef(false);
  const isEdit=Boolean(member), today=localDate();
  const draftKey=isEdit?member.id:'new';
  const ownerKey=companyId(app.workflow);
  const saved=app.workflow.companyDrafts?.[draftKey];
  const draft=saved?.companyId===ownerKey?saved:newHelperDraft(member?.id||draftId,member);
  const step=isEdit?new URLSearchParams(search).get('step')||'personal':stepKey||'personal';
  const review=step==='review';
  const index=companyRegistrationSteps.findIndex(([key])=>key===step);
  const locationFor=(key, fromReview=false)=>isEdit?`/company/helpers/${member.id}/edit?step=${key}${fromReview?'&from=review':''}`:`/company/helpers/new/${key}${fromReview?'?from=review':''}`;
  const requireDocuments=!isEdit;
  const errorFor=key=>registrationError(key,draft,today,{requireDocuments});
  const summaries=[draft.name||'Name and contact details',draft.services.join(' · ')||'Services and experience', [draft.employmentType,draft.livingArrangement].filter(Boolean).join(' · ')||'Work arrangements',draft.availabilityType==='dates'?`${draft.availableDates.length} selected dates`:[...draft.days].sort().map(day=>weekdays[day]).join(', ')||'Working days',draft.serviceAreas.join(' · ')||'Rates and service areas',`${Object.values(draft.companyDocuments).filter(Boolean).length} files saved`];

  function change(values={}) {
    setError('');
    app.setWorkflow(current=>{
      const previous=current.companyDrafts?.[draftKey];
      const base=previous?.companyId===ownerKey?previous:draft;
      return {...current,companyDrafts:{...current.companyDrafts,[draftKey]:{...base,...values,companyId:ownerKey}}};
    });
  }
  const field=key=>({value:draft[key]??'',onChange:event=>change({[key]:event.target.value})});

  function submit(event) {
    event.preventDefault();
    if(!review){
      const message=errorFor(step);
      if(message){setError(message);return;}
      change();
      go(locationFor(new URLSearchParams(search).get('from')==='review'?'review':companyRegistrationSteps[index+1]?.[0]||'review'));
      return;
    }
    const invalid=companyRegistrationSteps.find(([key])=>errorFor(key));
    if(invalid){setError(errorFor(invalid[0]));return;}
    if(submitted.current)return;
    submitted.current=true;
    const record=saveCompanyMember(draft,member,ownerKey,new Date().toISOString());
    app.setWorkflow(current=>{
      const drafts={...current.companyDrafts};
      delete drafts[draftKey];
      const helper=record.id===registeredHelperId ? {...current.helper,avatar:record.image||''} : current.helper;
      return {...current,helper,companyDrafts:drafts,team:current.team.some(item=>item.id===record.id)
        ?current.team.map(item=>item.id===record.id?record:item):[...current.team,record]};
    });
    go(isEdit?`/company/helpers/${record.id}`:`/company/helpers/new/submitted?id=${encodeURIComponent(record.id)}`,{replace:true});
  }

  if(!review&&index<0)return <Navigate to={locationFor('personal')} replace/>;
  const Step=stepContent[index];
  return <CompanyPage className="company-registration">
    <div className="company-progress" aria-label={t(review?'Review Profile':`Step ${index+1} of 6`)}>
      {companyRegistrationSteps.map(([key,title],i)=><span key={key} title={t(title)} className={review||i<=index?'filled':''}/>)}</div>
    <motion.form key={step} initial={reduced?false:{opacity:0,y:8}} animate={{opacity:1,y:0}} transition={{duration:.24}} onSubmit={submit}>
      <header className="company-heading"><small>{t(review?'Final review':`Step ${index+1} of 6`)}</small><h2>{t(review?'Review Profile':companyRegistrationSteps[index][1])}</h2><p>{t(review?'Make sure everything is ready.':companyRegistrationSteps[index][2])}</p></header>
      {review ? <>
        <div className="company-review-identity"><HelperPortrait name={draft.name} photo={profilePortrait(draft)}/><h3>{t(draft.name||'New Helper')}</h3><CompanyPill tone="mint">{t(draft.services.join(' · ')||'Services to confirm')}</CompanyPill><p>{t(draft.experience??0)}{t(" years’ experience · ")}{t(draft.location||'Area to confirm')}</p></div>
        <div className="company-review-list">{companyRegistrationSteps.map(([key,title],i)=><Link className="company-review-row" to={locationFor(key,true)} key={key}>
          <span className="company-icon-box"><CompanyIcon name={icons[i]}/></span><span><strong>{t(title)}</strong><small>{t(summaries[i])}</small></span>
          <CompanyPill tone={errorFor(key)?'peach':'mint'}>{t(errorFor(key)?'Incomplete':'Ready')}</CompanyPill><span className="company-review-edit">{t("Edit")}</span></Link>)}</div>
        <section className="company-form-card"><h3>{t("Profile Visibility")}</h3><p>{t("Approved profiles can be published for house owners. Contact details and documents stay in helper management.")}</p></section>
      </> : <Step draft={draft} change={change} field={field} requireDocuments={requireDocuments}/>}
      {error&&<p className="flow-error" role="alert">{t(error)}</p>}
      <div className="company-form-actions"><CompanyAction type="submit">{t(review?(isEdit?'Save Changes':'Submit for Approval'):index===5||new URLSearchParams(search).get('from')==='review'?'Review Profile':'Continue')} <CompanyIcon name="arrow"/></CompanyAction>
        {review||index>0?<Link to={locationFor(companyRegistrationSteps[review?5:index-1][0])} className="company-text-link">{t("Previous step")}</Link>:null}
        <button type="button" className="company-text-link" onClick={()=>{change();app.setToast('Draft saved.');go(isEdit?`/company/helpers/${member.id}`:'/company/helpers');}}>{t("Save as draft")}</button></div>
    </motion.form>
  </CompanyPage>;
}
