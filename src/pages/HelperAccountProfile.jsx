import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { BrandIcon, BrandVisual } from '../components/BrandVisual.jsx';
import HelperAvailability from '../components/HelperAvailability.jsx';
import HelperPortrait from '../components/HelperPortrait.jsx';
import ProfileEditor from '../components/ProfileEditor.jsx';
import { useApp } from '../context/ScreenContext.jsx';
import { getHelperBookings, helperBookingGroup, serviceRate, verificationState } from '../data/helperDashboard.js';
import { profilePortrait } from '../data/helperPortrait.js';
import { parseDate } from '../data/schedule.js';
import { localDate } from '../data/workflow.js';
import './helper-account-profile.css';

const profileLinks = [
  ['Skill Passport', 'Professional milestones', 'person', '/helper/passport'],
  ['Experience & qualifications', 'Skills and work history', 'experience', '/helper/experience'],
  ['Documents', 'Manage your uploaded files', 'document', '/helper/documents'],
  ['Ratings & reviews', 'Feedback from homeowners', 'star', '/helper/reviews'],
  ['Earnings', 'Payments and withdrawals', 'wallet', '/helper/earnings'],
];
const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const dayFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' });
const timeFormat = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' });
const rateFormat = new Intl.NumberFormat('en-EG', { maximumFractionDigits: 2 });

function scheduleSummary(profile) {
  const today = localDate();
  const pause = parseDate(profile.unavailableUntil);
  if (pause && profile.unavailableUntil >= today) return `Paused through ${dayFormat.format(pause)}`;

  const days = weekdays.filter((_, index) => profile.days?.includes(index));
  const dates = new Set((profile.availableDates || []).filter(date => date >= today && parseDate(date)));
  const pattern = profile.availabilityType === 'dates'
    ? dates.size ? `${dates.size} upcoming ${dates.size === 1 ? 'date' : 'dates'}` : 'No upcoming dates'
    : days.length === weekdays.length ? 'Every day' : days.join(', ');
  const start = new Date(`2000-01-01T${profile.workWindow?.start}`);
  const end = new Date(`2000-01-01T${profile.workWindow?.end}`);
  const hours = Number.isFinite(+start) && Number.isFinite(+end) ? `${timeFormat.format(start)} – ${timeFormat.format(end)}` : '';
  return [pattern, hours].filter(Boolean).join(' · ') || 'Set your working days and hours';
}

function ProfileRates({ app, profile }) {
  const services = [...new Set(profile.services || [])];
  const pricingProfile = { ...profile, price: profile.rate ?? profile.price };
  return <section className="helper-profile-card helper-profile-rates" aria-labelledby="helper-rates-title">
    <div className="helper-profile-section-heading">
      <h2 id="helper-rates-title">Rates & availability</h2>
      <Link to="/helper/rates" state={{ fromHelperProfile: true }} aria-label="Edit rates and availability">Edit <BrandIcon name="chevron" /></Link>
    </div>
    {services.length ? <dl className="helper-profile-rate-list">{services.map(service => {
      const { amount, unit } = serviceRate(pricingProfile, service);
      const formatted = Number.isFinite(Number(amount)) && Number(amount) > 0 ? rateFormat.format(Number(amount)) : '';
      return <div key={service}>
        <dt><span><BrandVisual context={service} /></span>{service}</dt>
        <dd>{formatted ? <><strong>EGP {formatted}</strong><small> / {unit === 'hour' ? 'hour' : 'day'}</small></> : 'Rate not set'}</dd>
      </div>;
    })}</dl> : <p className="helper-profile-copy">Add the services you offer to set your rates.</p>}
    <div className="helper-profile-hours">
      <div><span className="helper-profile-hours-icon"><BrandIcon name="calendar" /></span><div><strong>Working schedule</strong><p>{scheduleSummary(profile)}</p></div></div>
      <HelperAvailability workflow={app.workflow} setWorkflow={app.setWorkflow} />
    </div>
  </section>;
}

function ProfileIdentity({ profile, bookings, onEdit, editing }) {
  const name = profile.name || 'Your helper profile';
  const completed = bookings.filter(booking => ['Completed', 'Reviewed'].includes(booking.status)).length;
  const requests = bookings.filter(booking => helperBookingGroup(booking) === 'Requests').length;
  return <section className="helper-profile-identity" aria-labelledby="helper-profile-name">
    <div className="helper-profile-identity-row">
      <HelperPortrait name={name} photo={profilePortrait(profile)} className="helper-profile-photo" />
      <div>
        <span>House Helper</span>
        <h2 id="helper-profile-name">{name}</h2>
        <p><BrandIcon name="pin" /> {profile.area || 'Add your service area'}</p>
      </div>
      <button type="button" className="helper-profile-edit" aria-expanded={editing} aria-label="Edit profile" onClick={onEdit}><BrandIcon name="edit" /></button>
    </div>
    <div className="helper-profile-stats">
      <Link to="/helper/requests"><strong>{requests}</strong><span>Requests</span></Link>
      <Link to="/schedule?tab=Completed"><strong>{completed}</strong><span>Completed</span></Link>
      <Link to="/helper/experience"><strong>{profile.experience ?? '—'}</strong><span>Years of experience</span></Link>
    </div>
  </section>;
}

function ProfileVerification({ profile }) {
  const status = verificationState(profile.verification);
  const tone = status === 'Verified' ? 'verified' : status === 'Under review' ? 'pending' : 'action';
  return <Link to="/helper/verification" className={`helper-profile-verification ${tone}`}>
    <span className="helper-profile-link-icon"><BrandIcon name="shield" /></span>
    <strong>Verification</strong>
    <span className="helper-profile-status">{status}</span>
    <BrandIcon name="chevron" />
  </Link>;
}

function ProfileDetails({ profile, phone, onEdit }) {
  const languages = Array.isArray(profile.languages) ? profile.languages.join(', ') : profile.languages;
  const fields = [['Service area', profile.area], ['Phone', profile.phone || phone], ['Email', profile.email],
    ['Preferred contact', profile.contactPreference], ['Languages', languages]];
  return <section className="helper-profile-card" aria-labelledby="helper-details-title">
    <div className="helper-profile-section-heading"><h2 id="helper-details-title">Personal details</h2><button type="button" aria-label="Edit personal details" onClick={onEdit}>Edit <BrandIcon name="chevron" /></button></div>
    {profile.bio && <p className="helper-profile-copy" dir="auto">{profile.bio}</p>}
    <dl className="helper-profile-details">{fields.map(([label, value]) => <div key={label}>
      <dt>{label}</dt><dd dir="auto" className={value ? undefined : 'missing'}>{value || 'Not added'}</dd>
    </div>)}</dl>
  </section>;
}

export default function HelperAccountProfile() {
  const app = useApp();
  const location = useLocation();
  const [editing, setEditing] = useState(location.state?.editProfile === true);
  const profile = app.workflow.helper;
  const bookings = getHelperBookings(app.bookings, profile);
  const openEditor = () => setEditing(true);

  return <main className="helper-account-profile" aria-label="Helper profile">
    <ProfileIdentity profile={profile} bookings={bookings} onEdit={openEditor} editing={editing} />
    <ProfileVerification profile={profile} />
    <ProfileRates app={app} profile={profile} />
    <ProfileDetails profile={profile} phone={app.workflow.phone} onEdit={openEditor} />
    <section className="helper-profile-card" aria-labelledby="helper-settings-title">
      <div className="helper-profile-section-heading"><h2 id="helper-settings-title">Professional profile</h2></div>
      <div className="helper-profile-links">{profileLinks.map(([title, subtitle, icon, path]) => <Link key={path} to={path}>
        <span className="helper-profile-link-icon"><BrandIcon name={icon} /></span><span><strong>{title}</strong><small>{subtitle}</small></span><BrandIcon name="chevron" />
      </Link>)}</div>
    </section>
    <div className="helper-profile-card helper-profile-links" aria-label="Account settings">
      <Link to="/flow/support"><span>Help & support</span><BrandIcon name="chevron" /></Link>
      <Link to="/roles"><span>Switch account type</span><BrandIcon name="chevron" /></Link>
      <button type="button" className="helper-profile-logout" onClick={app.logout}><span>Log out</span><BrandIcon name="exit" /></button>
    </div>
    {editing && <ProfileEditor data={profile} role="helper" onClose={() => setEditing(false)} />}
  </main>;
}
