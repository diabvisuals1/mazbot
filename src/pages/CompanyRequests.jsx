import { dateFormatter } from "../data/language.js";
import { t } from "../data/messages.js";
import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { BrandVisual } from '../components/BrandVisual.jsx';
import { BookingHelperPortrait } from '../components/HelperPortrait.jsx';
import { useApp } from '../context/ScreenContext.jsx';
import { companyRequestGroup, companyRequestStates } from '../data/companyWorkspace.js';
import { bookingStage } from '../data/operations.js';
import { bookingTime, parseDate, scheduleStatus } from '../data/schedule.js';
import { CompanyDialog, CompanyEmpty, CompanyIcon, CompanyPage } from './CompanyControls.jsx';
import { money } from './FlowControls.jsx';
import { timeRange, useScheduleClock } from './SchedulePage.jsx';
import './company-requests.css';

const filterGroups = [
  { label: 'Requests', stages: ['New requests', 'Awaiting assignment', 'Awaiting helper', 'Negotiation', 'Agreement', 'Awaiting payment'] },
  { label: 'Service', stages: ['Confirmed', 'Active', 'Issues'] },
  { label: 'History', stages: ['Completed', 'Closed', 'Expired'] },
];
const allStages = filterGroups.flatMap(group => group.stages);
const legacyFilters = new Map([['in review', 'Negotiation'], ['assigned', 'Awaiting helper']]);
const dateFormat = dateFormatter('en-GB', { day: 'numeric', month: 'short' });
const updatedAt = booking => booking.history?.at(-1)?.at || booking.createdAt || '';
const countLabel = count => `${count} ${count === 1 ? 'request' : 'requests'}`;

function matchesStage(row, filter) {
  if (filter === 'All') return true;
  if (filter === 'New requests') return row.requestGroup === filter;
  return row.stage === filter;
}

function RequestCard({ row: { booking, stage }, now, returnPath }) {
  const date = parseDate(booking.date);
  const slot = bookingTime(booking);
  const when = [date && dateFormat.format(date), slot.start != null && timeRange(slot)].filter(Boolean).join(' · ');
  const duration = Number(booking.requirements?.hours ?? booking.hours);
  const tone = ['Confirmed', 'Active', 'Completed'].includes(stage) ? 'mint' :
    ['Issues', 'Awaiting assignment', 'Awaiting helper'].includes(stage) ? 'peach' :
      ['Negotiation', 'Agreement', 'Awaiting payment'].includes(stage) ? 'lilac' : 'cream';
  const status = stage === 'Awaiting assignment' ? stage : scheduleStatus(booking, 'company', now);

  return <Link className={`company-request-card ${tone}`} to={'/company/requests/' + encodeURIComponent(booking.id)} state={{ requestsReturn: returnPath }}>
    <div className="company-request-card-top">
      <span><strong>{t(booking.service || 'Home service')}</strong><small>{t(booking.owner || 'House owner')}</small></span>
      <span className="company-request-status">{t(status)}</span>
    </div>
    {(when || booking.address) && <div className="company-request-meta">
      {when && <span><CompanyIcon name="clock" /><span>{when}{t(duration > 0 && ` · ${duration} ${duration === 1 ? 'hr' : 'hrs'}`)}</span></span>}
      {booking.address && <span><CompanyIcon name="pin" /><span>{t(booking.address)}</span></span>}
    </div>}
    <div className="company-request-card-bottom">
      {booking.helper ? <BookingHelperPortrait booking={booking} loading="lazy" /> : <span className="company-request-empty-portrait"><CompanyIcon name="person" /></span>}
      <span><small>{t("Assigned helper")}</small><strong>{t(booking.helper || 'Unassigned')}</strong></span>
      {booking.price != null && <b>{t(money(booking.price))}</b>}
      <span className="company-request-arrow"><CompanyIcon name="arrow" /></span>
    </div>
  </Link>;
}

function RequestFilterSheet({ current, counts, onApply, onDismiss }) {
  const [draft, setDraft] = useState(current);
  const [groupIndex, setGroupIndex] = useState(() => Math.max(0, filterGroups.findIndex(group => group.stages.includes(current))));
  const [closing, setClosing] = useState(false);
  useEffect(() => {
    const background = [...document.querySelectorAll('.device > .app-scroll, .device > nav, .device > .shared-topbar')];
    const previous = background.map(node => node.inert);
    background.forEach(node => { node.inert = true; });
    return () => background.forEach((node, index) => { node.inert = previous[index]; });
  }, []);
  useEffect(() => {
    if (!closing) return;
    const timeout = setTimeout(onDismiss, 380);
    return () => clearTimeout(timeout);
  }, [closing, onDismiss]);

  function apply() {
    if (closing) return;
    onApply(draft);
    setClosing(true);
  }

  return <CompanyDialog title={t("Filter requests")} className="company-request-filter" sheet closing={closing} onClose={() => setClosing(true)} onExited={onDismiss}>
    <div className="company-request-filter-groups" role="group" aria-label={t("Status groups")}>
      {filterGroups.map((group, index) => <button key={group.label} type="button" aria-pressed={groupIndex === index} onClick={() => setGroupIndex(index)}>{t(group.label)}</button>)}
    </div>
    <fieldset key={groupIndex} className="company-request-filter-list" aria-label={t(`${filterGroups[groupIndex].label} statuses`)}>
      {filterGroups[groupIndex].stages.map(status => <label key={status}>
        <span>{t(status)}</span><small>{t(counts[status])}</small><input name="request-status" type="radio" checked={draft === status} onChange={() => setDraft(status)} />
      </label>)}
    </fieldset>
    <div className="company-request-filter-footer">
      <button type="button" onClick={() => setDraft('All')} disabled={draft === 'All'}>{t("Reset")}</button>
      <button type="button" onClick={apply} disabled={closing}>{t("Show ")}{t(countLabel(counts[draft]))}</button>
    </div>
  </CompanyDialog>;
}

export default function CompanyRequests() {
  const app = useApp();
  const { search } = useLocation();
  const [params, setParams] = useSearchParams();
  const [filterOpen, setFilterOpen] = useState(false);
  const trigger = useRef(null);
  const now = useScheduleClock();
  const key = params.get('status')?.toLowerCase();
  const filter = allStages.find(status => status.toLowerCase() === key) || legacyFilters.get(key) || 'All';
  const all = [...app.bookings].sort((a, b) => updatedAt(b).localeCompare(updatedAt(a))).map(booking => ({
    booking, stage: bookingStage(booking, now)[0], requestGroup: companyRequestGroup(booking, now),
  }));
  const list = all.filter(row => matchesStage(row, filter));
  const openCount = all.filter(({ booking, stage }) => companyRequestStates.includes(booking.status) && stage !== 'Expired').length;
  const awaiting = all.filter(({ stage }) => stage === 'Awaiting assignment').length;
  const counts = Object.fromEntries(['All', ...allStages].map(status => [status, all.filter(row => matchesStage(row, status)).length]));

  function selectFilter(status) {
    if (status === filter) return;
    setParams(previous => {
      const next = new URLSearchParams(previous);
      if (status === 'All') next.delete('status'); else next.set('status', status.toLowerCase());
      return next;
    }, { replace: true });
  }

  function dismissFilter() {
    setFilterOpen(false);
    requestAnimationFrame(() => trigger.current?.focus());
  }

  return <CompanyPage className="company-requests-page">
    <section className="company-requests-summary" aria-label={t("Open requests summary")}>
      <div><span>{t("Open requests")}</span><strong>{t(openCount)}</strong>{awaiting > 0 && <small>{t(awaiting)}{t(" awaiting assignment")}</small>}</div>
      <BrandVisual src="/assets/company/team.png" />
    </section>
    <div className="company-requests-toolbar">
      <div aria-live="polite"><h2>{t(filter === 'All' ? 'All requests' : filter)}</h2><span>{t(countLabel(list.length))}</span></div>
      <button type="button" className="company-requests-filter-trigger" ref={trigger} onClick={() => setFilterOpen(true)} aria-haspopup="dialog" aria-expanded={filterOpen}>
        <CompanyIcon name="filter" />{t(" Filters")}{filter !== 'All' && <span aria-label={t("1 filter applied")}>{t(1)}</span>}
      </button>
    </div>
    {list.length ? <ul className="company-requests-list" aria-label={t("Booking requests")}>{list.map(row =>
      <li key={row.booking.id}><RequestCard row={row} now={now} returnPath={'/company/requests' + search} /></li>)}</ul> :
      <CompanyEmpty title={t(filter === 'All' ? 'No booking requests' : 'No matching requests')}
        detail={filter === 'All' ? 'Requests for your team will appear here.' : 'Try a different status to see more requests.'} art="/assets/a362e.png" />}
    {filterOpen && <RequestFilterSheet current={filter} counts={counts} onApply={selectFilter} onDismiss={dismissFilter} />}
  </CompanyPage>;
}
