import { dateFormatter } from "../data/language.js";
import { t } from "../data/messages.js";
import React from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import HomeWeek from '../components/HomeWeek.jsx';
import { useApp } from '../context/ScreenContext.jsx';
import { companyActiveStates, companyRequestGroup, companyRequestStates, companyTeam } from '../data/companyWorkspace.js';
import { isAssignedHelper, verificationState } from '../data/helperDashboard.js';
import { bookingStage, dayCapacity } from '../data/operations.js';
import { buildScheduleDay, countScheduleBookings, dateKey, parseDate, weekStart } from '../data/schedule.js';
import { CompanyAppointmentCard } from './CompanyBookings.jsx';
import { CompanyAction, CompanyIcon, CompanyPage, teamArt } from './CompanyControls.jsx';
import { useScheduleClock } from './SchedulePage.jsx';
import './company-dashboard.css';

const activities = [
  ['Team Capacity', 'team', '/company/capacity'],
  ['Company Messages', 'chat', '/company/messages'],
  ['Issue Management', 'shield', '/company/issues'],
  ['Performance & Payments', 'wallet', '/company/analytics'],
];
const latest = booking => booking.history?.at(-1)?.at || booking.createdAt || '';
const teamCount = count => `${count} ${count === 1 ? 'helper' : 'helpers'} on your team`;
const dateTitle = dateFormatter('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });

function DashboardOverview({ memberCount, verification, free, newRequests, date }) {
  return <>
    <Link className={`company-dash-verification${verification === 'Verified' ? ' verified' : ''}`} to="/company/verification">
      <span className="company-dash-icon"><CompanyIcon name="shield" /></span><strong>{t("Company Verification")}</strong>
      <small>{t(verification)}</small><CompanyIcon name="chevron" />
    </Link>
    <section className="company-dash-hero" aria-labelledby="company-team-title">
      <div><h2 id="company-team-title">{t("Your team")}</h2><p>{t(teamCount(memberCount))}</p>
        <CompanyAction to="/company/helpers">{t("Manage Helpers ")}<CompanyIcon name="arrow" /></CompanyAction>
      </div>
      <span className="company-dash-hero-art" aria-hidden="true"><img src={teamArt} alt="" /></span>
    </section>
    <div className="company-dash-metrics" aria-label={t("Company overview")}>
      <DashboardMetric label={t("New requests")} count={newRequests} icon="requests" tone="peach" to="/company/requests?status=new+requests" />
      <DashboardMetric label={t("Helpers with free time")} count={free} icon="clock" tone="lilac" to={'/company/capacity?date=' + date} />
    </div>
  </>;
}

function DashboardMetric({ label, count, icon, tone, to }) {
  return <Link className={`company-dash-metric ${tone}`} to={to}>
    <span className="company-dash-icon"><CompanyIcon name={icon} /></span>
    <span><strong>{t(count)}</strong><small>{t(label)}</small></span>
    <CompanyIcon name="arrow" />
  </Link>;
}

function DashboardSchedule({ bookings, members, day, today, date, onSelect }) {
  const scheduled = [...day.rows.filter(row => row.type === 'booking').map(row => row.booking), ...day.unscheduled]
    .sort((a, b) => Number(companyActiveStates.includes(b.status)) - Number(companyActiveStates.includes(a.status)));
  const title = today === date ? 'Today’s Schedule' : dateTitle.format(parseDate(date));
  const returnPath = '/company/dashboard' + (date === today ? '' : '?date=' + date);
  return <section className="company-home-schedule company-dash-schedule" aria-labelledby="company-home-schedule-title">
    <div className="company-dash-heading">
      <div aria-live="polite"><h2 id="company-home-schedule-title">{t(title)}</h2><p>{t(day.count)} {t(day.count === 1 ? 'service' : 'services')}{t(" scheduled")}</p></div>
      <Link to={'/company/bookings?date=' + date}>{t("View Schedule ")}<CompanyIcon name="arrow" /></Link>
    </div>
    <HomeWeek selected={date} startDate={parseDate(weekStart(date))} onSelect={onSelect}
      countForDate={dayKey => countScheduleBookings(bookings, dayKey)} selectionId="company-home-selected-day" />
    <div className="company-dash-appointments" aria-live="polite">
      {t(scheduled.length ? scheduled.slice(0, 3).map(booking => <CompanyAppointmentCard key={booking.id} booking={booking}
        member={members.find(member => isAssignedHelper(booking, member))} returnPath={returnPath} />) :
        <div className="company-dash-schedule-empty"><CompanyIcon name="calendar" /><p>{t("No services scheduled for this day.")}</p></div>)}
    </div>
  </section>;
}

function DashboardActions({ date }) {
  return <section className="company-dash-actions" aria-labelledby="company-dash-actions-title">
    <div className="company-dash-heading"><h2 id="company-dash-actions-title">{t("Operations")}</h2>
      <Link to="/company/helpers/new/personal"><CompanyIcon name="add" />{t(" Add Helper")}</Link></div>
    <div className="company-dash-actions-grid">{activities.map(([label, icon, path]) => <Link key={path} to={path === '/company/capacity' ? `${path}?date=${date}` : path}>
      <span className="company-dash-icon"><CompanyIcon name={icon} /></span><strong>{t(label)}</strong>
    </Link>)}</div>
  </section>;
}

export default function CompanyDashboard() {
  const app = useApp();
  const now = useScheduleClock();
  const today = dateKey(now);
  const [params, setParams] = useSearchParams();
  const date = parseDate(params.get('date')) ? params.get('date') : today;
  const members = companyTeam(app.workflow);
  const verification = verificationState(app.workflow.company.verification);
  const day = buildScheduleDay(app.bookings, date, { now });
  const requests = app.bookings.filter(booking => companyRequestStates.includes(booking.status) && companyRequestGroup(booking, now) !== 'Expired')
    .sort((a, b) => latest(b).localeCompare(latest(a)));
  const capacity = members.map(member => dayCapacity(member, app.bookings, date, now));
  const attention = [
    ['Booking issues', app.bookings.filter(booking => bookingStage(booking, now)[0] === 'Issues').length, '/company/issues'],
    ['Requests without a helper', requests.filter(booking => bookingStage(booking, now)[0] === 'Awaiting assignment').length, '/company/requests?status=awaiting+assignment'],
    ['Requests closing soon', requests.filter(booking => booking.status === 'Requested' && Date.parse(booking.date + 'T' + booking.time) - +now < 86_400_000).length, '/company/requests'],
    ['Verification reviews', members.filter(member => verificationState(member.verification) === 'Under review').length, '/company/helpers'],
    ['Schedule conflicts', capacity.filter(entry => entry.conflicts.length).length, '/company/capacity?date=' + date],
  ].filter(([, count]) => count > 0);

  function selectDay(dayKey) {
    setParams(previous => {
      const next = new URLSearchParams(previous);
      if (dayKey === today) next.delete('date'); else next.set('date', dayKey);
      return next;
    }, { replace: true });
  }

  return <CompanyPage className="company-home company-dashboard">
    <DashboardOverview memberCount={members.length} verification={verification} date={date}
      newRequests={requests.filter(booking => companyRequestGroup(booking, now) === 'New requests').length}
      free={capacity.filter(entry => entry.free.length > 0).length} />
    {attention.length > 0 && <details className="company-dash-attention">
      <summary><span className="company-dash-icon"><CompanyIcon name="clock" /></span><strong>{t("Needs your attention")}</strong><span>{t(attention.reduce((sum, [, count]) => sum + count, 0))}</span><CompanyIcon name="chevron" /></summary>
      {attention.map(([label, count, to]) => <Link key={label} to={to}>{t(label)}<strong>{count}</strong></Link>)}
    </details>}
    <DashboardSchedule bookings={app.bookings} members={members} day={day} today={today} date={date} onSelect={selectDay} />
    <DashboardActions date={date} />
    {requests.length > 0 && <section className="company-dash-recent" aria-labelledby="company-dash-recent-title">
      <div className="company-dash-heading"><h2 id="company-dash-recent-title">{t("Recent requests")}</h2><Link to="/company/requests">{t("View all ")}<CompanyIcon name="arrow" /></Link></div>
      {requests.slice(0, 2).map(booking => <Link className="company-dash-request-row" key={booking.id} to={'/company/requests/' + encodeURIComponent(booking.id)}>
        <span className="company-dash-icon"><CompanyIcon name="requests" /></span>
        <span><strong>{t(booking.service || 'Home service')}</strong><small>{t(booking.owner || 'House owner')} · {t(bookingStage(booking, now)[0])}</small></span><CompanyIcon name="chevron" />
      </Link>)}
    </section>}
  </CompanyPage>;
}
