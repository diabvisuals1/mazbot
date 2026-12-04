import { dateFormatter } from "../data/language.js";
import { t } from "../data/messages.js";
import React, { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import HomeWeek from '../components/HomeWeek.jsx';
import { BrandIcon } from '../components/BrandVisual.jsx';
import { useApp } from '../context/ScreenContext.jsx';
import { getHelperBookings, helperBookingStatus, verificationState } from '../data/helperDashboard.js';
import { helperInboxRows } from '../data/helperMessages.js';
import { localDate } from '../data/workflow.js';
import { bookingTime, buildScheduleDay } from '../data/schedule.js';

const scheduledStatuses = new Set(['Confirmed', 'Trial', 'Active', 'Issue reported', 'Completion pending']);
const dayFormatter = dateFormatter('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
const timeFormatter = dateFormatter('en-US', { hour: 'numeric', minute: '2-digit' });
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
  const verification = verificationState(helper.verification);
  const bookings = getHelperBookings(app.bookings, helper);
  const requests = bookings.filter(booking => helperBookingStatus(booking) === 'Requested').length;
  const current = bookings.find(booking => ['Trial', 'Active', 'Issue reported', 'Completion pending'].includes(booking.status));
  const upcoming = bookings.filter(booking => booking.status === 'Confirmed' && booking.date >= today).sort((a,b) => (a.date+a.time).localeCompare(b.date+b.time))[0];
  const unread = helperInboxRows(app).reduce((count, chat) => count + chat.unread, 0);
  const weekStart = new Date(today + 'T12:00:00');
  weekStart.setDate(weekStart.getDate() - weekStart.getDay());
  const schedule = buildScheduleDay(bookings.filter(booking=>scheduledStatuses.has(booking.status)),selectedDate);
  const scheduled = [...schedule.rows.filter(entry=>entry.type==='booking').map(entry=>entry.booking), ...schedule.unscheduled];
  const appointment = scheduled[0] || (selectedDate===today ? upcoming : null);
  const dayLabel = selectedDate === today ? 'Today' : dayFormatter.format(new Date(selectedDate + 'T12:00:00'));
  const slot=appointment&&bookingTime(appointment);
  const time = slot?.start!=null ? new Date(slot.start) : null;
  const endTime = slot?.end!=null ? new Date(slot.end) : null;
  const timeLabel = !time || Number.isNaN(time.getTime()) ? '' : endTime
    ? `${timeFormatter.format(time)} – ${timeFormatter.format(endTime)}`
    : timeFormatter.format(time);

  return (
    <main className="helper-home" data-node-id="2732:3918">
      {verification !== 'Verified' && <Link className={'helper-home-verification' + (verification === 'Under review' ? ' under-review' : '')} to="/helper/verification">
        <span className="helper-home-verification-icon"><img src={assetRoot + 'requests.svg'} alt="" /></span>
        <span><strong>{t("Verification")}</strong><small>{t(verification)}</small></span>
        <BrandIcon />
      </Link>}
      {!helper.ready && <Link className="helper-home-setup" to="/helper/experience">{t("Complete your profile ")}<BrandIcon /></Link>}
      <Link className="helper-requests" to="/helper/requests">
        <span className="helper-requests-icon"><img src={assetRoot + 'requests.svg'} alt="" /></span>
        <span><strong>{t("Booking Requests")}</strong><small>{t(requests ? `${requests} new ${requests === 1 ? 'request' : 'requests'} to review` : 'No new requests')}</small></span>
        <img src={assetRoot + 'requests-arrow.svg'} alt="" />
      </Link>
      {current && <Link className="helper-requests" to={'/helper/service/' + current.id}>
        <span className="helper-requests-icon"><img src={assetRoot + 'requests.svg'} alt="" /></span>
        <span><strong>{t(current.service)}</strong><small>{t(current.status === 'Completion pending' ? 'Awaiting completion confirmation' : current.status==='Issue reported'?'Support is reviewing this service':'Open service workspace')}</small></span>
        <img src={assetRoot + 'requests-arrow.svg'} alt="" />
      </Link>}

      <HomeWeek selected={selectedDate} onSelect={setSelectedDate} bookings={bookings} startDate={weekStart} />

      <section aria-labelledby="helper-work-title">
        <h2 id="helper-work-title" className="helper-work-title">{t("Your Work, organized")}</h2>
        <DashboardCard className="helper-card--schedule" art="schedule.png" to={`/schedule?date=${scheduled.length ? selectedDate : appointment?.date || selectedDate}`}>
          <h3>{t("Schedule")}</h3>
          <div aria-live="polite" className="helper-schedule-summary">
            <strong>{t(appointment ? (scheduled.length?'':'Next · ')+appointment.service : 'No bookings scheduled')}{t(scheduled.length>1?' + '+(scheduled.length-1)+' more':'')}</strong>
            <p>{t(!scheduled.length && appointment ? dayFormatter.format(new Date(appointment.date + 'T12:00:00')) : dayLabel)}{t(timeLabel ? ` · ${timeLabel}` : '')}</p>
            {appointment && <div className="helper-schedule-meta">
              {appointment.address && <span className="helper-schedule-address"><img src={assetRoot + 'location.svg'} alt="" /><span>{t(appointment.address)}</span></span>}
              <span className="helper-schedule-status"><img src={assetRoot + 'status-dot.svg'} alt="" />{t(appointment.status)}</span>
            </div>}
          </div>
          <CardAction icon="schedule-arrow.svg">{t("View Schedule")}</CardAction>
        </DashboardCard>
        <div className="helper-card-row helper-card-row--account">
          <DashboardCard className="helper-card--profile" art="profile-badge.webp" to="/account">
            <h3>{t("My profile")}</h3>
            <p>{t("Showcase your skills")}</p>
            <small>{t("Experience")}<br />{t("CV")} · {t("Reviews")}</small>
            <CardAction icon="edit-arrow.svg">{t("Edit")}</CardAction>
          </DashboardCard>
          <DashboardCard className="helper-card--chat" art="chats.png" to="/chats">
            <h3>{t("Messages")}</h3>
            <p>{t(unread ? `${unread} unread` : 'No unread')}</p>
          </DashboardCard>
        </div>
      </section>
    </main>
  );
}
