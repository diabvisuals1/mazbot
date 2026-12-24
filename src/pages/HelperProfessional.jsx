import { t } from "../data/messages.js";
import React, { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useApp } from '../context/ScreenContext.jsx';
import { BrandVisual } from '../components/BrandVisual.jsx';
import { Action, Card, Check, Form, Hero, Input, Select, Shell, Textarea } from './FlowControls.jsx';
import { localDate, services, uid } from '../data/workflow.js';
import { getHelperBookings, updateProfessionalProfile, verificationState } from '../data/helperDashboard.js';
import { readHelperDocument, removeHelperDocument, saveHelperDocument } from '../data/helperDocuments.js';
import { parseDate } from '../data/schedule.js';
import '../styles/helper-journey.css';

const week = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const supportedDocumentTypes = ['application/pdf', 'image/jpeg', 'image/png'];
const documentOptions = [
  ['identity', 'Identity document', true],
  ['supporting', 'Supporting document', false],
  ['certificate', 'Professional certificate', false],
];

function useProfessionalProfile() {
  const app = useApp();
  const save = changes => app.setWorkflow(current => updateProfessionalProfile(current, changes, '/assets/home-avatar.svg'));
  return { app, profile: app.workflow.helper, save, navigate: useNavigate() };
}

function Experience() {
  const { profile, save, navigate } = useProfessionalProfile();
  const [selected, setSelected] = useState(profile.services || []);
  function submit(fields) {
    if (!selected.length) throw new Error('Choose at least one service.');
    save({
      name: fields.name.trim(),
      experience: Number(fields.experience),
      skills: fields.skills.trim(),
      qualifications: fields.qualifications.trim(),
      workHistory: fields.workHistory.trim(),
      certifications: fields.certifications.trim(),
      services: selected,
    });
    navigate('/helper/documents');
  }
  return <Shell title={t("Experience & qualifications")}>
    <Form label={t("Save & Continue")} submit={submit}>
      <Card tone="mint">
        <Input label={t("Full name")} name="name" required minLength={2} defaultValue={profile.name} />
        <Input label={t("Years of experience")} name="experience" type="number" min="0" max="60" required defaultValue={profile.experience} />
        <h2>{t("Services offered")}</h2>
        <div className="booking-chips">
          {services.map(service => <button type="button" key={service} aria-pressed={selected.includes(service)} onClick={() =>
            setSelected(current => current.includes(service) ? current.filter(item => item !== service) : [...current, service])
          }>{t(service)}</button>)}
        </div>
      </Card>
      <Card tone="peach">
        <Input label={t("Professional skills")} name="skills" defaultValue={profile.skills} />
        <Textarea label={t("Qualifications")} name="qualifications" defaultValue={profile.qualifications} />
        <Textarea label={t("Previous work")} name="workHistory" defaultValue={profile.workHistory} />
        <Input label={t("Certifications (optional)")} name="certifications" defaultValue={profile.certifications} />
      </Card>
    </Form>
  </Shell>;
}

function Documents() {
  const { profile, save, navigate } = useProfessionalProfile();
  const [slots, setSlots] = useState(profile.documentSlots || {});
  const [pending, setPending] = useState(null);
  const [error, setError] = useState('');
  const [preview, setPreview] = useState(null);
  const pendingRef = useRef(false);

  useEffect(() => () => { if (preview?.url) URL.revokeObjectURL(preview.url); }, [preview]);

  async function changeDocument(key, file) {
    if (pendingRef.current) return;
    if (file && (!supportedDocumentTypes.includes(file.type) || file.size === 0 || file.size > 8 * 1024 * 1024)) {
      setError('Choose a non-empty JPG, PNG, or PDF under 8 MB.');
      return;
    }
    const old = slots[key];
    setError('');
    setPreview(null);
    pendingRef.current = true;
    setPending(key);
    const next = { ...slots };
    try {
      if (file) {
        const id = old?.id || uid();
        await saveHelperDocument(id, file);
        next[key] = { id, name: file.name, type: file.type };
      } else {
        await removeHelperDocument(old.id);
        delete next[key];
      }
      setSlots(next);
      save({ documentSlots: next, documents: Object.values(next).map(item => item.name), verification: 'Not submitted' });
    } catch {
      setError('The file could not be saved on this device. Please try again.');
    } finally {
      pendingRef.current = false;
      setPending(null);
    }
  }

  async function openPreview(document) {
    setError('');
    try {
      const blob = await readHelperDocument(document.id);
      if (!blob) throw new Error('File unavailable');
      setPreview({ url: URL.createObjectURL(blob), ...document });
    } catch {
      setError('This file is unavailable on this device. Replace it to continue.');
    }
  }

  function submit() {
    if (!slots.identity) {
      setError('Add your identity document before submitting.');
      return;
    }
    save({ verification: 'Under review', verificationUpdatedAt: new Date().toISOString() });
    navigate('/helper/verification');
  }

  return <Shell title={t("Upload documents")}>
    <Hero title={t("Your supporting documents")} text={t("Choose a clear JPG, PNG, or PDF up to 8 MB. Files stay on this device.")} image="/assets/265f7.png" />
    {documentOptions.map(([key, label, required]) => <Card key={key}>
      <h2>{t(label)}</h2>
      <p aria-live="polite">{t(pending === key ? 'Saving file…' : slots[key]?.name || (required ? 'Required' : 'Optional'))}</p>
      <Input label={t(slots[key] ? 'Replace ' + label.toLowerCase() : 'Choose ' + label.toLowerCase())} type="file" accept="image/jpeg,image/png,application/pdf" disabled={!!pending} onChange={event => {
        const file = event.currentTarget.files[0];
        event.currentTarget.value = '';
        if (file) void changeDocument(key, file);
      }} />
      {slots[key] && <div className="flow-toolbar">
        <Action secondary onClick={() => openPreview(slots[key])}>{t("Preview")}</Action>
        <Action secondary disabled={!!pending} onClick={() => changeDocument(key)}>{t("Remove")}</Action>
      </div>}
    </Card>)}
    {preview && <Card tone="mint">
      <h2>{t(preview.name)}</h2>
      {preview.type.startsWith('image/') ? <img className="helper-document-preview" src={preview.url} alt={t(preview.name)} /> :
        <a className="professional-link" href={preview.url} target="_blank" rel="noreferrer">{t("Open PDF preview")}</a>}
      <Action secondary onClick={() => setPreview(null)}>{t("Close preview")}</Action>
    </Card>}
    {error && <p className="flow-error" role="alert">{t(error)}</p>}
    <Action disabled={!!pending} onClick={submit}>{t("Submit for Verification")}</Action>
  </Shell>;
}

const verificationCopy = {
  'Not submitted': 'Add your identity document to start verification.',
  'Under review': 'Your submission is waiting for review.',
  'Additional information required': 'Check your documents and replace any missing or unclear copies.',
  Verified: 'Your professional profile is verified.',
  'Verification unsuccessful': 'Review your documents before sending a new submission.',
};

function Verification() {
  const { profile } = useProfessionalProfile();
  const status = verificationState(profile.verification);
  return <Shell title={t("Verification status")}>
    <Hero title={t(status)} text={t(verificationCopy[status])} image="/assets/265f7.png" />
    <Card>
      <h2>{t("Verification progress")}</h2>
      <ol className="flow-history">
        <li><strong>{t("Documents")}</strong><small>{t(profile.documents?.length ? 'Added' : 'Waiting for documents')}</small></li>
        <li><strong>{t("Review")}</strong><small>{t(status)}</small></li>
      </ol>
      {profile.verificationNote && <p>{t(profile.verificationNote)}</p>}
    </Card>
    <Action to="/helper/rates">{t("Service rates & availability")}</Action>
    <Action secondary to="/helper/documents">{t(status === 'Not submitted' ? 'Upload documents' : 'Manage documents')}</Action>
  </Shell>;
}

function Rates() {
  const { app, profile, save, navigate } = useProfessionalProfile();
  const { state } = useLocation();
  const [days, setDays] = useState(profile.days || [0, 1, 2, 3, 4]);
  const [excluded, setExcluded] = useState(profile.unavailableDates || []);
  const [exceptionDate, setExceptionDate] = useState('');
  const [scheduleType, setScheduleType] = useState(profile.availabilityType || 'weekly');
  const [dates,setDates] = useState(profile.availableDates || []);
  const [leave,setLeave] = useState(profile.leavePeriods || []);
  const [newLeave,setNewLeave] = useState({start:'',end:''});
  const offered = profile.services || [];
  function submit(fields) {
    if (!profile.name || !offered.length) throw new Error('Complete your professional profile first.');
    if (fields.available && (scheduleType==='weekly'?!days.length:!dates.length)) throw new Error('Choose at least one available day.');
    if (fields.start >= fields.end) throw new Error('Working hours must end after they start.');
    const serviceRates = Object.fromEntries(offered.map(service => [service, {
      amount: Number(fields[service + '-rate']),
      unit: fields[service + '-unit'],
    }]));
    const rate = serviceRates[offered[0]].amount;
    save({ serviceRates, rate, days, availabilityType:scheduleType, availableDates:dates, leavePeriods:leave,
      unavailableUntil:fields.unavailableUntil||'', travelBufferMinutes:Number(fields.travelBufferMinutes),
      workWindow: { start: fields.start, end: fields.end }, unavailableDates: excluded, available: Boolean(fields.available), ready: true });
    if (state?.fromHelperProfile) app.goBack('/account');
    else navigate('/helper/home');
  }
  return <Shell title={t("Rates & availability")}>
    {!offered.length && <Action secondary to="/helper/experience">{t("Add your services")}</Action>}
    <Form label={t("Save Changes")} submit={submit}>
      <Card tone="peach">
        <h2>{t("Service rates")}</h2>
        {offered.map(service => <div key={service} className="helper-form-pair">
          <Input name={service + '-rate'} type="number" label={t(service + ' · EGP')} required min="1" max="10000" defaultValue={profile.serviceRates?.[service]?.amount ?? profile.rate} />
          <Select name={service + '-unit'} label={t("Pricing")} defaultValue={profile.serviceRates?.[service]?.unit || 'day'}><option value="day">{t("Per day")}</option><option value="hour">{t("Per hour")}</option></Select>
        </div>)}
      </Card>
      <Card tone="mint">
        <h2>{t("Working days")}</h2>
        <Check name="available" defaultChecked={profile.available !== false}>{t("Available for work")}</Check>
        <Select label={t("Availability pattern")} value={scheduleType} onChange={event=>setScheduleType(event.target.value)}><option value="weekly">{t("Repeat weekly")}</option><option value="dates">{t("Specific dates")}</option></Select>
        {scheduleType==='weekly'?<div className="booking-chips booking-days">{week.map((day, index) => <button key={day} type="button" aria-pressed={days.includes(index)} onClick={() =>
          setDays(old => old.includes(index) ? old.filter(value => value !== index) : [...old, index])
        }>{t(day)}</button>)}</div>:<AvailableDates dates={dates} onChange={setDates}/>}
        <div className="helper-form-pair">
          <Input type="time" name="start" label={t("Starts at")} required defaultValue={profile.workWindow?.start || '09:00'} />
          <Input type="time" name="end" label={t("Ends at")} required defaultValue={profile.workWindow?.end || '17:00'} />
        </div>
        <Input label={t("Travel buffer (minutes)")} name="travelBufferMinutes" type="number" min="0" max="180" defaultValue={profile.travelBufferMinutes || 0}/>
      </Card>
      <Card>
        <h2>{t("Unavailable dates")}</h2>
        <Input type="date" label={t("Add an unavailable date")} min={localDate()} value={exceptionDate} onChange={event => setExceptionDate(event.target.value)} />
        <Action secondary disabled={!exceptionDate || exceptionDate < localDate() || excluded.includes(exceptionDate)} onClick={() => { setExcluded(old => [...old, exceptionDate].sort()); setExceptionDate(''); }}>{t("Add date")}</Action>
        {excluded.map(date => <button key={date} type="button" className="professional-link" aria-label={t('Remove unavailable date') + ' ' + t(date)} onClick={() => setExcluded(old => old.filter(day => day !== date))}>{t(date)} · {t('Remove')}</button>)}
        <Input label={t("Pause new work through")} name="unavailableUntil" type="date" defaultValue={profile.unavailableUntil || ''}/>
        <div className="helper-form-pair">
          <Input label={t("Leave starts")} type="date" value={newLeave.start} onChange={event=>setNewLeave({...newLeave,start:event.target.value})}/>
          <Input label={t("Leave ends")} type="date" min={newLeave.start} value={newLeave.end} onChange={event=>setNewLeave({...newLeave,end:event.target.value})}/>
        </div>
        <Action secondary disabled={!parseDate(newLeave.start)||!parseDate(newLeave.end)||newLeave.end<newLeave.start||leave.some(value=>value.start===newLeave.start&&value.end===newLeave.end)}
          onClick={()=>{setLeave([...leave,newLeave]);setNewLeave({start:'',end:''});}}>{t("Add leave period")}</Action>
        {leave.map(period=><button key={period.start+period.end} type="button" className="professional-link" onClick={()=>setLeave(leave.filter(item=>item!==period))}>{t(period.start)} – {t(period.end)} · {t('Remove')}</button>)}
        <p>{t("Confirmed bookings stay on your schedule.")}</p>
      </Card>
    </Form>
  </Shell>;
}

function AvailableDates({ dates, onChange }) {
  const [date,setDate] = useState('');
  return <><Input label={t("Available date")} type="date" value={date} min={localDate()} onChange={event=>setDate(event.target.value)}/>
    <Action secondary disabled={!parseDate(date)||date<localDate()||dates.includes(date)} onClick={()=>{onChange([...dates,date].sort());setDate('');}}>{t("Add available date")}</Action>
    {dates.map(value=><button key={value} type="button" className="professional-link" onClick={()=>onChange(dates.filter(item=>item!==value))}>{t(value)} · Remove</button>)}
  </>;
}

function SkillPassport() {
  const { app, profile } = useProfessionalProfile();
  const checks=[
    ['Professional introduction', profile.bio, '/account'],
    ['Services and experience', profile.services?.length && profile.experience != null && profile.experience!=='', '/helper/experience'],
    ['Skills and qualifications', profile.skills?.length || profile.qualifications, '/helper/experience'],
    ['Working hours', profile.workWindow, '/helper/rates'],
    ['Verification', verificationState(profile.verification)==='Verified', '/helper/verification'],
  ];
  const complete=checks.filter(([,value])=>Boolean(value)).length;
  const history=getHelperBookings(app.bookings,profile);
  const verified=verificationState(profile.verification);
  return <Shell title={t("Skill Passport")}>
    <Hero title={t(profile.name||'Your professional profile')} text={t(profile.bio||'Show your experience and qualifications.')} image="/assets/helper-home/final/profile-badge.webp"/>
    <Card tone="mint"><h2>{t("Profile completion")}</h2><p>{complete}{t(" of ")}{t(checks.length)}{t(" sections complete")}</p><progress className="work-metric-bar" value={complete} max={checks.length} aria-label={t("Profile sections complete")}/>
      {checks.filter(([,value])=>!value).map(([label,,path])=><Action key={label} secondary to={path}>{t("Update ")}{t(label.toLowerCase())}</Action>)}</Card>
    <Card><h2>{t("Experience and qualifications")}</h2><p>{t((profile.services||[]).join(' · ')||'Add services')}</p>
      <p>{t(profile.experience??0)}{t(" years of experience · ")}{t(history.filter(booking=>['Completed','Reviewed'].includes(booking.status)).length)}{t(" completed services")}</p>
      {profile.skills&&<p>{t(Array.isArray(profile.skills)?profile.skills.join(' · '):profile.skills)}</p>}{profile.qualifications&&<p>{t(profile.qualifications)}</p>}
      <Action secondary to="/helper/reviews">{t("View Ratings & Reviews")}</Action></Card>
    <Card><h2>{t("Verification and certificates")}</h2><p>{verified}</p>
      <p>{t(profile.documentSlots?.certificate?'Certificate on file':'No certificate on file')}</p><Action secondary to="/helper/documents">{t("Review documents")}</Action></Card>
  </Shell>;
}

function Reviews() {
  const { app, profile } = useProfessionalProfile();
  const reviews = getHelperBookings(app.bookings, profile).filter(booking => booking.review).reverse();
  const average = reviews.length ? reviews.reduce((sum, booking) => sum + Number(booking.review.rating), 0) / reviews.length : 0;
  return <Shell title={t("Ratings & reviews")}>
    {reviews.length ? <>
      <Hero title={t(average.toFixed(1) + ' out of 5')} text={t(reviews.length + ' homeowner ' + (reviews.length === 1 ? 'review' : 'reviews'))} image="/assets/265f7.png" />
      <Card><h2>{t("Rating distribution")}</h2>{[5, 4, 3, 2, 1].map(stars => {
        const count = reviews.filter(booking => Number(booking.review.rating) === stars).length;
        return <label className="helper-rating-row" key={stars}><span>{stars}{t(" stars")}</span><meter min="0" max={reviews.length} value={count} /><span>{count}</span></label>;
      })}</Card>
      {reviews.map(booking => <Card key={booking.id}>
        <h2>{t(booking.owner || 'Homeowner')}</h2>
        <p>{t(booking.review.rating)}{t(" stars · ")}{t(booking.service)} · {t(booking.history?.findLast(entry => entry.event === 'review')?.at?.slice(0, 10) || booking.date)}</p>
        <p>{t(booking.review.text)}</p>
      </Card>)}
    </> : <Card tone="mint"><BrandVisual context="profile" /><h2>{t("No reviews yet")}</h2><p>{t("Homeowners can leave a review after a completed service.")}</p></Card>}
    <Action secondary to="/account">{t("Back to profile")}</Action>
  </Shell>;
}

const pages = {
  '/helper/experience': Experience,
  '/helper/documents': Documents,
  '/helper/verification': Verification,
  '/helper/rates': Rates,
  '/helper/reviews': Reviews,
  '/helper/passport': SkillPassport,
};

export function HelperProfessional({ path }) {
  const Screen = pages[path];
  return Screen ? <Screen /> : null;
}

export function isProfessionalRoute(path) {
  return Object.hasOwn(pages, path);
}
