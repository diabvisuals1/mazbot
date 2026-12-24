import { dateFormatter } from "../data/language.js";
import { t } from "../data/messages.js";
import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { BrandIcon, BrandVisual } from '../components/BrandVisual.jsx';
import { BookingHelperPortrait } from '../components/HelperPortrait.jsx';
import ProfileEditor from '../components/ProfileEditor.jsx';
import { ProfileRoleBadge, profileRoleCharacter } from '../components/ProfileRolePicker.jsx';
import { useApp } from '../context/ScreenContext.jsx';
import { bookingTime, parseDate, scheduleStatus } from '../data/schedule.js';
import { ProfileAccountDetails, ProfileAccountLinks } from './ProfileAccountSections.jsx';

const liveStates = new Set(['Active', 'Trial', 'Issue reported', 'Completion pending']);
const visitDate = dateFormatter('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
const visitTime = dateFormatter('en-US', { hour: 'numeric', minute: '2-digit' });
const bookingPath = booking => '/flow/bookings/' + encodeURIComponent(booking.id);
const lastUpdated = booking => booking.history?.at(-1)?.at || booking.createdAt || booking.date || '';

function visitLabel(booking) {
  const date = parseDate(booking.date);
  const { start } = bookingTime(booking);
  return [date && visitDate.format(date), start != null && visitTime.format(start)].filter(Boolean).join(' · ');
}

function OwnerVisit({ bookings }) {
  const now = Date.now();
  const current = bookings.filter(booking => liveStates.has(booking.status)).sort((a, b) => lastUpdated(b).localeCompare(lastUpdated(a)))[0];
  const next = bookings.filter(booking => booking.status === 'Confirmed' && bookingTime(booking).start > now)
    .sort((a, b) => bookingTime(a).start - bookingTime(b).start)[0];
  const booking = current || next;
  return <section aria-labelledby="owner-visit-title">
    <div className="persona-profile-section-heading"><h2 id="owner-visit-title">{t("Your schedule")}</h2><Link to="/schedule">{t("View schedule ")}<BrandIcon name="chevron" /></Link></div>
    {booking ? <Link className="persona-profile-panel owner-profile-visit" to={bookingPath(booking)}>
      <span className="owner-profile-visit-art"><BrandVisual context={booking.service || 'booking'} /></span>
      <span><small>{t(current ? scheduleStatus(booking, 'owner') : 'Next visit')}</small><strong>{t(booking.service)}</strong>
        <span>{t([booking.helper, visitLabel(booking)].filter(Boolean).join(' · '))}</span></span>
      <BrandIcon name="chevron" />
    </Link> : <Link className="persona-profile-panel owner-profile-visit" to="/schedule">
      <span className="owner-profile-visit-art"><BrandIcon name="calendar" /></span><span><strong>{t("No upcoming visits")}</strong><span>{t("View your bookings")}</span></span><BrandIcon name="chevron" />
    </Link>}
  </section>;
}

function OwnerRecents({ bookings }) {
  if (!bookings.length) return null;
  const recent = [...bookings].sort((a, b) => lastUpdated(b).localeCompare(lastUpdated(a))).slice(0, 3);
  return <section aria-labelledby="owner-recent-title">
    <div className="persona-profile-section-heading"><h2 id="owner-recent-title">{t("Recent bookings")}</h2><Link to="/flow/bookings">{t("View all ")}<BrandIcon name="chevron" /></Link></div>
    <div className="persona-profile-panel owner-profile-recent">{recent.map(booking => <Link key={booking.id} to={bookingPath(booking)}>
      {booking.helper ? <BookingHelperPortrait booking={booking} /> : <BrandVisual context={booking.service || 'booking'} />}
      <span><strong>{t(booking.service)}</strong><small>{t([booking.helper, scheduleStatus(booking, 'owner')].filter(Boolean).join(' · '))}</small></span>
      <BrandIcon name="chevron" />
    </Link>)}</div>
  </section>;
}

export default function OwnerAccountProfile() {
  const app = useApp();
  const { state } = useLocation();
  const [editor, setEditor] = useState(state?.editProfile ? 'profile' : null);
  const { profile, bookings } = app;
  const orders = app.workflow.orders || [];
  const address = [profile.address, profile.building && `Building ${profile.building}`, profile.apartment && `Apt. ${profile.apartment}`].filter(Boolean).join(', ');
  const name = profile.name || 'Your profile';
  const character = profileRoleCharacter(profile.characterRole, profile.gender);
  return <main className="persona-account-profile owner-account-profile" aria-label={t("House Owner profile")}>
    <section className="owner-profile-identity" aria-labelledby="owner-profile-name">
      <div className="profile-avatar-stack">
        <img data-morph="me" className="owner-profile-avatar" src={profile.avatar || '/assets/home-avatar.svg'} alt="" />
        <ProfileRoleBadge character={character} />
      </div>
      <div><span>{t("House Owner")}</span><h2 id="owner-profile-name" dir="auto">{t(name)}</h2></div>
      <button className="persona-profile-edit" type="button" onClick={() => setEditor('profile')} aria-label={t("Edit profile")} aria-expanded={editor === 'profile'}><BrandIcon name="edit" /></button>
    </section>
    <section className="owner-profile-home" aria-labelledby="owner-home-title">
      <div><h2 id="owner-home-title">{t("My home")}</h2>
        <p><BrandIcon name="pin" /><span dir="auto">{t(profile.area || 'Add your area')}</span></p>
        {address && <small dir="auto" title={address}>{address}</small>}
        <button type="button" onClick={() => setEditor('home')} aria-expanded={editor === 'home'}>{t("Edit home details ")}<BrandIcon /></button>
      </div>
      <BrandVisual src="/assets/b713a.png" />
    </section>
    <OwnerVisit bookings={bookings} />
    <div className="owner-profile-tiles" aria-label={t("Saved items and orders")}>
      <button type="button" onClick={() => app.setModal('favorites')}><span><BrandIcon name="heart" /><BrandIcon name="arrow" /></span><strong>{t("Saved items")}</strong><small>{t(app.saved.length)}{t(" saved")}</small></button>
      <Link to="/orders"><span><BrandIcon name="document" /><BrandIcon name="arrow" /></span><strong>{t("My orders")}</strong><small>{t(orders.length)} {t(orders.length === 1 ? 'order' : 'orders')}</small></Link>
    </div>
    <OwnerRecents bookings={bookings} />
    <section className="persona-profile-panel persona-profile-account owner-profile-services" aria-label={t("Home services")}>
      <Link to="/services">{t("Find a helper ")}<BrandIcon name="chevron" /></Link>
      <Link to="/monitoring">{t("Home monitoring ")}<BrandIcon name="chevron" /></Link>
    </section>
    <ProfileAccountDetails title={t("Personal details")} description={t(profile.bio)} fields={[
      ['Full name', profile.name], ['Phone', profile.phone || app.workflow.phone], ['Email', profile.email],
      ['Preferred contact', profile.contactPreference],
    ]} />
    <ProfileAccountLinks onLogout={app.logout} />
    {editor && <ProfileEditor data={profile} role="owner" showRoleSelection={editor === 'profile'} entryField={editor === 'home' ? 'area' : undefined} onClose={() => setEditor(null)} />}
  </main>;
}
