import React, { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import HomeWeek from '../components/HomeWeek.jsx';
import { useApp } from '../context/ScreenContext.jsx';
import { getHelperBookings, getHelperUnread, getServiceEarnings, helperBookingStatus, verificationState } from '../data/helperDashboard.js';
import { localDate } from '../data/workflow.js';
import { HelperAvailability } from './AccountProfile.jsx';

const scheduledStatuses = new Set(['Confirmed', 'Trial', 'Active', 'Issue reported', 'Completion pending']);
const dayFormatter = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
const timeFormatter = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' });
const MotionLink = motion.create(Link);
const assetRoot = '/assets/helper-home/final/';

function DashboardCard({ className, art, children, ...props }) {
  const reduced = useReducedMotion();
  return (
    <MotionLink className={`helper-card ${className}`} whileTap={reduced ? undefined : { scale: 0.98 }} {...props}>
      <span className="helper-card-art" aria-hidden="true">
        <img src={assetRoot + art} draggable={false} decoding="async" alt="" />
      </span>
      <div className="helper-card-copy">{children}</div>
    </MotionLink>
  );
}

function CardAction({ children, icon }) {
  return <span className="helper-card-action">{children}<img src={assetRoot + icon} alt="" /></span>;
}

export default function HelperHome() {
  const app = useApp();
  const today = localDate();
  const [selectedDate, setSelectedDate] = useState(today);
  if (app.workflow.role !== 'helper') return <Navigate to="/roles" replace />;

  const helper = app.workflow.helper;
  const bookings = getHelperBookings(app.bookings, helper);
  const requests = bookings.filter(booking => helperBookingStatus(booking) === 'Requested').length;
  const current = bookings.find(booking => ['Trial', 'Active', 'Completion pending'].includes(booking.status));
  const upcoming = bookings.filter(booking => booking.status === 'Confirmed' && booking.date >= today).sort((a,b) => (a.date+a.time).localeCompare(b.date+b.time))[0];
  const earnings = bookings.filter(booking => ['Completed', 'Reviewed'].includes(booking.status)).reduce((sum, booking) => sum + getServiceEarnings(booking), 0);
  const unread = bookings.reduce((count, booking) => count + getHelperUnread(app.messages, app.chatMeta, booking), 0);
  const weekStart = new Date(today + 'T12:00:00');
  weekStart.setDate(weekStart.getDate() - weekStart.getDay());
  const scheduled = bookings
    .filter(booking => booking.date === selectedDate && scheduledStatuses.has(booking.status))
    .sort((a, b) => (a.time || '').localeCompare(b.time || ''));
  const appointment = scheduled[0];
  const dayLabel = selectedDate === today ? 'Today' : dayFormatter.format(new Date(selectedDate + 'T12:00:00'));
  const time = appointment?.time ? new Date(selectedDate + 'T' + appointment.time) : null;
  const hours = Number(appointment?.requirements?.hours);
  const endTime = time && Number.isFinite(hours) && hours > 0 ? new Date(time.getTime() + hours * 3_600_000) : null;
  const timeLabel = !time || Number.isNaN(time.getTime()) ? '' : endTime
    ? `${timeFormatter.format(time)} – ${timeFormatter.format(endTime)}`
    : timeFormatter.format(time);

  return (
    <main className="helper-home" data-node-id="2732:3918">
      <Link className="helper-requests" to="/helper/requests">
        <span className="helper-requests-icon"><img src={assetRoot + 'requests.svg'} alt="" /></span>
        <span><strong>Job Requests</strong><small>{requests ? `${requests} new ${requests === 1 ? 'offer' : 'offers'} to review` : 'No new requests'}</small></span>
        <img src={assetRoot + 'requests-arrow.svg'} alt="" />
      </Link>
      {current && <Link className="helper-requests" to={'/flow/bookings/' + current.id}>
        <span className="helper-requests-icon"><img src={assetRoot + 'requests.svg'} alt="" /></span>
        <span><strong>{current.service}</strong><small>{current.status === 'Completion pending' ? 'Awaiting completion confirmation' : 'Service in progress'}</small></span>
        <img src={assetRoot + 'requests-arrow.svg'} alt="" />
      </Link>}

      <DashboardCard className="helper-card--hero" art="jobs-briefcase.png" to="/helper/jobs">
        <h2>Find Your<br />next job</h2>
        <p>Work that fits your skills<br />and Schedule.</p>
        <span className="helper-hero-cta">Find jobs <img src={assetRoot + 'jobs-arrow.svg'} alt="" /></span>
      </DashboardCard>

      <HomeWeek selected={selectedDate} onSelect={setSelectedDate} bookings={bookings} startDate={weekStart} />

      <section aria-labelledby="helper-work-title">
        <h2 id="helper-work-title" className="helper-work-title">Your Work, organized</h2>
        <DashboardCard className="helper-card--schedule" art="schedule.png" to={`/schedule?date=${selectedDate}`}>
          <h3>Schedule</h3>
          <div aria-live="polite" className="helper-schedule-summary">
            <strong>{appointment?.service || 'No jobs scheduled'}</strong>
            <p>{!appointment && upcoming ? 'Next · ' + dayFormatter.format(new Date(upcoming.date + 'T12:00:00')) : dayLabel}{timeLabel ? ` · ${timeLabel}` : ''}</p>
            {appointment && <div className="helper-schedule-meta">
              {appointment.address && <span className="helper-schedule-address"><img src={assetRoot + 'location.svg'} alt="" /><span>{appointment.address}</span></span>}
              <span className="helper-schedule-status"><img src={assetRoot + 'status-dot.svg'} alt="" />{appointment.status}</span>
            </div>}
          </div>
          <CardAction icon="schedule-arrow.svg">View Schedule</CardAction>
        </DashboardCard>
        <div className="helper-card-row helper-card-row--account">
          <DashboardCard className="helper-card--profile" art="profile-badge.webp" to="/account">
            <h3>My profile</h3>
            <p>Showcase your skills</p>
            <small>Experience |<br />CV | Reviews</small>
            <CardAction icon="edit-arrow.svg">Edit</CardAction>
          </DashboardCard>
          <DashboardCard className="helper-card--chat" art="chats.png" to="/chats">
            <h3>Chats</h3>
            <p>{unread ? `${unread} unread` : 'No unread'}</p>
          </DashboardCard>
        </div>
      </section>
      <section className="helper-home-professional" aria-label="Professional settings">
        <HelperAvailability workflow={app.workflow} setWorkflow={app.setWorkflow}/>
        {!helper.ready && <Link to="/helper/experience"><strong>Complete your profile</strong><span>Get started ›</span></Link>}
        <Link to="/helper/verification"><strong>Verification</strong><span>{verificationState(helper.verification)} ›</span></Link>
        {helper.ready && <Link to="/helper/rates"><strong>Rates & availability</strong><span>Manage ›</span></Link>}
        <Link to="/helper/earnings"><strong>Earnings</strong><span>{'EGP ' + earnings.toLocaleString('en-GB')} ›</span></Link>
      </section>
    </main>
  );
}
