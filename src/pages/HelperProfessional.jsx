import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/ScreenContext.jsx';
import { BrandVisual } from '../components/BrandVisual.jsx';
import { Action, Card, Check, Empty, Form, Hero, Input, money, Select, Shell, Textarea } from './FlowControls.jsx';
import { localDate, services, uid } from '../data/workflow.js';
import { getHelperBookings, getServiceEarnings, updateProfessionalProfile, verificationState } from '../data/helperDashboard.js';
import { readHelperDocument, removeHelperDocument, saveHelperDocument } from '../data/helperDocuments.js';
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
  return <Shell title="Experience & qualifications">
    <Form label="Save & Continue" submit={submit}>
      <Card tone="mint">
        <Input label="Full name" name="name" required minLength={2} defaultValue={profile.name} />
        <Input label="Years of experience" name="experience" type="number" min="0" max="60" required defaultValue={profile.experience} />
        <h2>Services offered</h2>
        <div className="booking-chips">
          {services.map(service => <button type="button" key={service} aria-pressed={selected.includes(service)} onClick={() =>
            setSelected(current => current.includes(service) ? current.filter(item => item !== service) : [...current, service])
          }>{service}</button>)}
        </div>
      </Card>
      <Card tone="peach">
        <Input label="Professional skills" name="skills" defaultValue={profile.skills} />
        <Textarea label="Qualifications" name="qualifications" defaultValue={profile.qualifications} />
        <Textarea label="Previous work" name="workHistory" defaultValue={profile.workHistory} />
        <Input label="Certifications (optional)" name="certifications" defaultValue={profile.certifications} />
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

  return <Shell title="Upload documents">
    <Hero title="Your supporting documents" text="Choose a clear JPG, PNG, or PDF up to 8 MB. Files stay on this device." image="/assets/265f7.png" />
    {documentOptions.map(([key, label, required]) => <Card key={key}>
      <h2>{label}</h2>
      <p aria-live="polite">{pending === key ? 'Saving file…' : slots[key]?.name || (required ? 'Required' : 'Optional')}</p>
      <Input label={slots[key] ? 'Replace ' + label.toLowerCase() : 'Choose ' + label.toLowerCase()} type="file" accept="image/jpeg,image/png,application/pdf" disabled={!!pending} onChange={event => {
        const file = event.currentTarget.files[0];
        event.currentTarget.value = '';
        if (file) void changeDocument(key, file);
      }} />
      {slots[key] && <div className="flow-toolbar">
        <Action secondary onClick={() => openPreview(slots[key])}>Preview</Action>
        <Action secondary disabled={!!pending} onClick={() => changeDocument(key)}>Remove</Action>
      </div>}
    </Card>)}
    {preview && <Card tone="mint">
      <h2>{preview.name}</h2>
      {preview.type.startsWith('image/') ? <img className="helper-document-preview" src={preview.url} alt={preview.name} /> :
        <a className="professional-link" href={preview.url} target="_blank" rel="noreferrer">Open PDF preview</a>}
      <Action secondary onClick={() => setPreview(null)}>Close preview</Action>
    </Card>}
    {error && <p className="flow-error" role="alert">{error}</p>}
    <Action disabled={!!pending} onClick={submit}>Submit for Verification</Action>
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
  return <Shell title="Verification status">
    <Hero title={status} text={verificationCopy[status]} image="/assets/265f7.png" />
    <Card>
      <h2>Verification progress</h2>
      <ol className="flow-history">
        <li><strong>Documents</strong><small>{profile.documents?.length ? 'Added' : 'Waiting for documents'}</small></li>
        <li><strong>Review</strong><small>{status}</small></li>
      </ol>
      {profile.verificationNote && <p>{profile.verificationNote}</p>}
    </Card>
    <Action to="/helper/rates">Service rates & availability</Action>
    <Action secondary to="/helper/documents">{status === 'Not submitted' ? 'Upload documents' : 'Manage documents'}</Action>
  </Shell>;
}

function Rates() {
  const { profile, save, navigate } = useProfessionalProfile();
  const [days, setDays] = useState(profile.days || [0, 1, 2, 3, 4]);
  const [excluded, setExcluded] = useState(profile.unavailableDates || []);
  const [exceptionDate, setExceptionDate] = useState('');
  const offered = profile.services || [];
  function submit(fields) {
    if (!profile.name || !offered.length) throw new Error('Complete your professional profile first.');
    if (fields.available && !days.length) throw new Error('Choose at least one working day.');
    if (fields.start >= fields.end) throw new Error('Working hours must end after they start.');
    const serviceRates = Object.fromEntries(offered.map(service => [service, {
      amount: Number(fields[service + '-rate']),
      unit: fields[service + '-unit'],
    }]));
    const rate = serviceRates[offered[0]].amount;
    save({ serviceRates, rate, days, workWindow: { start: fields.start, end: fields.end }, unavailableDates: excluded, available: Boolean(fields.available), ready: true });
    navigate('/helper/home');
  }
  return <Shell title="Rates & availability">
    {!offered.length && <Action secondary to="/helper/experience">Add your services</Action>}
    <Form label="Save Changes" submit={submit}>
      <Card tone="peach">
        <h2>Service rates</h2>
        {offered.map(service => <div key={service} className="helper-form-pair">
          <Input name={service + '-rate'} type="number" label={service + ' · EGP'} required min="1" max="10000" defaultValue={profile.serviceRates?.[service]?.amount ?? profile.rate} />
          <Select name={service + '-unit'} label="Pricing" defaultValue={profile.serviceRates?.[service]?.unit || 'day'}><option value="day">Per day</option><option value="hour">Per hour</option></Select>
        </div>)}
      </Card>
      <Card tone="mint">
        <h2>Working days</h2>
        <Check name="available" defaultChecked={profile.available !== false}>Available for work</Check>
        <div className="booking-chips booking-days">{week.map((day, index) => <button key={day} type="button" aria-pressed={days.includes(index)} onClick={() =>
          setDays(old => old.includes(index) ? old.filter(value => value !== index) : [...old, index])
        }>{day}</button>)}</div>
        <div className="helper-form-pair">
          <Input type="time" name="start" label="Starts at" required defaultValue={profile.workWindow?.start || '09:00'} />
          <Input type="time" name="end" label="Ends at" required defaultValue={profile.workWindow?.end || '17:00'} />
        </div>
      </Card>
      <Card>
        <h2>Unavailable dates</h2>
        <Input type="date" label="Add an unavailable date" min={localDate()} value={exceptionDate} onChange={event => setExceptionDate(event.target.value)} />
        <Action secondary disabled={!exceptionDate || exceptionDate < localDate() || excluded.includes(exceptionDate)} onClick={() => { setExcluded(old => [...old, exceptionDate].sort()); setExceptionDate(''); }}>Add date</Action>
        {excluded.map(date => <button key={date} type="button" className="professional-link" aria-label={'Remove unavailable date ' + date} onClick={() => setExcluded(old => old.filter(day => day !== date))}>{date} · Remove</button>)}
      </Card>
    </Form>
  </Shell>;
}

function Earnings() {
  const { app, profile } = useProfessionalProfile();
  const [period, setPeriod] = useState('month');
  const all = getHelperBookings(app.bookings, profile);
  const filter = period === 'month' ? all.filter(booking => (booking.completedAt || booking.date || '').slice(0, 7) === localDate().slice(0, 7)) : all;
  const completed = filter.filter(booking => ['Completed', 'Reviewed'].includes(booking.status));
  const received = completed.reduce((total, booking) => total + getServiceEarnings(booking), 0);
  const pending = filter.filter(booking => ['Confirmed','Trial','Active','Completion pending'].includes(booking.status)).reduce((total, booking) => total + (Number(booking.price) || 0), 0);
  return <Shell title="Earnings">
    <Hero title={money(received)} text="Received service payments" image="/assets/a362e.png" />
    <div className="booking-chips" aria-label="Earnings period">
      {[['month','This month'],['all','All time']].map(([value,label]) => <button key={value} type="button" aria-pressed={period === value} onClick={() => setPeriod(value)}>{label}</button>)}
    </div>
    <Card><h2>Pending earnings</h2><strong>{money(pending)}</strong></Card>
    <h2 className="flow-section">Payment history</h2>
    {completed.map(booking => <Card key={booking.id}>
      <h2>{booking.service}</h2><p>{booking.date} · {booking.paidAt ? 'Payment recorded' : getServiceEarnings(booking) ? 'Payment recorded' : 'Payment pending'}</p>
      <strong>{money(getServiceEarnings(booking))}</strong><Action secondary to={'/flow/bookings/' + booking.id}>View booking</Action>
    </Card>)}
    {!completed.length && <Empty text="No completed services in this period." to="/schedule" action="View bookings" />}
  </Shell>;
}

function Reviews() {
  const { app, profile } = useProfessionalProfile();
  const reviews = getHelperBookings(app.bookings, profile).filter(booking => booking.review).reverse();
  const average = reviews.length ? reviews.reduce((sum, booking) => sum + Number(booking.review.rating), 0) / reviews.length : 0;
  return <Shell title="Ratings & reviews">
    {reviews.length ? <>
      <Hero title={average.toFixed(1) + ' out of 5'} text={reviews.length + ' homeowner ' + (reviews.length === 1 ? 'review' : 'reviews')} image="/assets/265f7.png" />
      <Card><h2>Rating distribution</h2>{[5, 4, 3, 2, 1].map(stars => {
        const count = reviews.filter(booking => Number(booking.review.rating) === stars).length;
        return <label className="helper-rating-row" key={stars}><span>{stars} stars</span><meter min="0" max={reviews.length} value={count} /><span>{count}</span></label>;
      })}</Card>
      {reviews.map(booking => <Card key={booking.id}>
        <h2>{booking.owner || 'Homeowner'}</h2>
        <p>{booking.review.rating} stars · {booking.service} · {booking.history?.findLast(entry => entry.event === 'review')?.at?.slice(0, 10) || booking.date}</p>
        <p>{booking.review.text}</p>
      </Card>)}
    </> : <Card tone="mint"><BrandVisual context="profile" /><h2>No reviews yet</h2><p>Homeowners can leave a review after a completed service.</p></Card>}
    <Action secondary to="/account">Back to profile</Action>
  </Shell>;
}

const pages = {
  '/helper/experience': Experience,
  '/helper/documents': Documents,
  '/helper/verification': Verification,
  '/helper/rates': Rates,
  '/helper/payments': Earnings,
  '/helper/earnings': Earnings,
  '/helper/reviews': Reviews,
};

export function HelperProfessional({ path }) {
  const Screen = pages[path];
  return Screen ? <Screen /> : null;
}

export function isProfessionalRoute(path) {
  return Object.hasOwn(pages, path);
}
