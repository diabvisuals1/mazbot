import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { BrandIcon, BrandVisual } from '../components/BrandVisual.jsx';
import { BookingHelperPortrait } from '../components/HelperPortrait.jsx';
import HomeWeek from '../components/HomeWeek.jsx';
import { useApp } from '../context/ScreenContext.jsx';
import { getHelperBookings, getServiceEarnings } from '../data/helperDashboard.js';
import {
  buildScheduleDay, bookingTime, countScheduleBookings, dateKey, parseDate, scheduleFilters,
  scheduleGroup, scheduleHistory, scheduleStatus, scheduleView, shiftDate, weekStart,
} from '../data/schedule.js';
import '../styles/schedule.css';

const weekdayLabel = new Intl.DateTimeFormat('en-GB', { weekday: 'long' });
const dateLabel = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long' });
const dayLabel = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' });
const monthLabel = new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric' });
const clock = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
const priceLabel = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 2 });
const MotionLink = motion.create(Link);
const ease = [.22, 1, .36, 1];

export function useScheduleClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    let timer;
    const update = () => {
      clearTimeout(timer);
      setNow(new Date());
      timer = setTimeout(update, 60_000 - Date.now() % 60_000 + 30);
    };
    timer = setTimeout(update, 60_000 - Date.now() % 60_000 + 30);
    window.addEventListener('focus', update);
    return () => { clearTimeout(timer); window.removeEventListener('focus', update); };
  }, []);
  return now;
}

export function ScheduleWeek({ selected, today, bookings, selectDay }) {
  const reduced = useReducedMotion();
  const touch = useRef(null);
  const start = weekStart(selected);
  const first = parseDate(start), last = parseDate(shiftDate(start, 6));
  const isSameMonth = first.getMonth() === last.getMonth();
  const weekLabel = isSameMonth ? monthLabel.format(first) : dayLabel.format(first) + ' – ' + dayLabel.format(last) + ' ' + last.getFullYear();
  const moveWeek = weeks => selectDay(shiftDate(selected, weeks * 7));
  return (
    <section className="schedule-week" aria-label="Schedule calendar">
      <div className="schedule-week-controls">
        <button className="schedule-week-arrow previous" type="button" aria-label="Previous week" onClick={() => moveWeek(-1)}><BrandIcon name="chevron"/></button>
        <span>{weekLabel}</span>
        <button className="schedule-today" type="button" onClick={() => selectDay(today)} aria-label="Go to today">Today</button>
        <button className="schedule-week-arrow" type="button" aria-label="Next week" onClick={() => moveWeek(1)}><BrandIcon name="chevron"/></button>
      </div>
      <motion.div key={start} className="schedule-week-days" initial={reduced ? false : { opacity: 0, y: 3 }} animate={{ opacity: 1, y: 0 }}
        transition={{ duration: reduced ? 0 : .2, ease }}
        onPointerDown={event => { touch.current = event.pointerType === 'touch' ? [event.clientX, event.clientY] : null; }}
        onPointerCancel={() => { touch.current = null; }}
        onPointerUp={event => {
          const origin = touch.current;
          touch.current = null;
          if (!origin) return;
          const x = event.clientX - origin[0], y = event.clientY - origin[1];
          if (Math.abs(x) >= 42 && Math.abs(x) > Math.abs(y) * 1.5) moveWeek(x < 0 ? 1 : -1);
        }}>
        <HomeWeek selected={selected} startDate={first} onSelect={selectDay}
          countForDate={day => countScheduleBookings(bookings, day)} selectionId="schedule-selected-day"/>
      </motion.div>
    </section>
  );
}

function ScheduleSegments({ active, select }) {
  const reduced = useReducedMotion();
  return <div className="schedule-segments" role="group" aria-label="Booking view">
    {['schedule', 'requests'].map(option => <button key={option} type="button" aria-pressed={active === option} onClick={() => select(option)}>
      {active === option && <motion.span aria-hidden="true" layoutId="schedule-segment-selection" transition={{ duration: reduced ? 0 : .24, ease }} />}
      <strong>{option === 'schedule' ? 'Schedule' : 'Requests'}</strong>
    </button>)}
  </div>;
}

function durationLabel(milliseconds) {
  const minutes = Math.floor(milliseconds / 60_000);
  if (minutes < 1) return 'Less than a minute';
  const hours = Math.floor(minutes / 60);
  const remaining = minutes % 60;
  return [hours && hours + (hours === 1 ? ' hour' : ' hours'), remaining && remaining + (remaining === 1 ? ' minute' : ' minutes')].filter(Boolean).join(' ');
}

export function timeRange({ start, end }) {
  if (start == null) return 'Time to confirm';
  if (end == null) return clock.format(start) + ' · Duration to confirm';
  const startText = clock.format(start), endText = clock.format(end);
  const sameDate = dateKey(new Date(start)) === dateKey(new Date(end));
  const samePeriod = startText.slice(-2) === endText.slice(-2);
  return (sameDate && samePeriod ? startText.slice(0, -3) : startText) + ' – ' + endText + (sameDate ? '' : ' next day');
}

function bookingTone(booking, now) {
  const group = scheduleGroup(booking, now);
  if (group === 'Completed') return 'complete';
  if (group === 'Upcoming') return 'upcoming';
  if (group === 'Active' && booking.status !== 'Completion pending' && booking.status !== 'Issue reported') return 'active';
  return group === 'Cancelled' ? 'closed' : 'pending';
}

export function BookingTile({ booking, time, role, now, returnPath, showDate, concurrent, outsideAvailability }) {
  const reduced = useReducedMotion();
  const helper = role === 'helper';
  const person = helper ? booking.owner || 'House owner' : booking.helper || 'Helper to be assigned';
  const amount = booking.price != null && booking.price !== '' ? Number(booking.price) : NaN;
  const recorded = helper ? getServiceEarnings(booking) : 0;
  const payable = recorded || amount;
  const status = scheduleStatus(booking, role, now);
  const tone = bookingTone(booking, now);
  const showAmount = Number.isFinite(payable) && (!helper || tone !== 'closed' || recorded > 0);
  const date = parseDate(booking.date ?? booking.requirements?.date);
  return <MotionLink className={'schedule-booking ' + tone} whileTap={reduced ? undefined : { scale: .985 }}
    to={'/flow/bookings/' + encodeURIComponent(booking.id)} state={{ scheduleReturn: returnPath }}>
    <span className="schedule-booking-art">{!helper && booking.helper
      ? <BookingHelperPortrait booking={booking}/>
      : <BrandVisual context={booking.service || 'booking'}/>}</span>
    <span className="schedule-booking-copy">
      <span className="schedule-booking-heading">
        <strong>{booking.service || 'Home service'}</strong><span className="schedule-booking-status">{status}</span>
      </span>
      <span className="schedule-booking-line"><BrandIcon name="person"/><span>{person}</span></span>
      {role==='company' && booking.owner && <span className="schedule-booking-line"><BrandIcon name="person"/><span>{booking.owner}</span></span>}
      {(helper || role==='company') && booking.address && <span className="schedule-booking-line"><BrandIcon name="pin"/><span>{booking.address}</span></span>}
      <span className="schedule-booking-meta">
        <span className="schedule-booking-line"><BrandIcon name="clock"/><span>{showDate && date ? dayLabel.format(date) + ' · ' : ''}{timeRange(time)}</span></span>
        {showAmount && <span className="schedule-booking-price"><strong>EGP {priceLabel.format(payable)}</strong>
          {helper && <small>{recorded > 0 ? 'Recorded' : tone === 'complete' ? 'Pending' : 'Expected'}</small>}
        </span>}
      </span>
      {concurrent && <span className="schedule-booking-note">{helper ? 'Schedule conflict' : 'Concurrent service'}</span>}
      {outsideAvailability && <span className="schedule-booking-note">Outside availability</span>}
    </span>
  </MotionLink>;
}

function GapCard({ gap }) {
  const reduced = useReducedMotion();
  const [open, setOpen] = useState(false);
  const duration = durationLabel(gap.end - gap.start);
  const labels = { free: duration + ' free', available: duration + ' available',
    unavailable: 'Unavailable', outside: 'Outside working hours', unknown: 'Unoccupied time', travel: 'Travel buffer' };
  return <div className="schedule-gap">
    <button type="button" aria-expanded={open} onClick={() => setOpen(value => !value)}>
      <BrandIcon name="pause"/><strong>{labels[gap.availability]}</strong>
      <span className="schedule-gap-chevron"><BrandIcon name="chevron"/></span>
    </button>
    <AnimatePresence initial={false}>
      {open && <motion.div className="schedule-gap-details" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }}
        exit={{ height: 0, opacity: 0 }} transition={{ duration: reduced ? 0 : .24, ease }}>
        <p>{clock.format(gap.start)} – {clock.format(gap.end)}{new Date(gap.end).getHours() === 0 ? ' next day' : ''} · {duration.toLowerCase()}</p>
      </motion.div>}
    </AnimatePresence>
  </div>;
}

function CurrentTime({ entry }) {
  return <div className="schedule-now">
    <span><b>NOW</b><time dateTime={new Date(entry.start).toISOString()}>{clock.format(entry.start)}</time></span>
    <i aria-hidden="true"/>
    <div>{entry.during && <small>During {entry.during.length === 1 ? entry.during[0].booking.service || 'service' : 'concurrent services'}</small>}</div>
  </div>;
}

function TimeRail({ entry }) {
  const nextDay = dateKey(new Date(entry.start)) !== dateKey(new Date(entry.end));
  return <span className={'schedule-time ' + (entry.type === 'gap' ? 'muted' : '')}>
    <time dateTime={new Date(entry.start).toISOString()}>{clock.format(entry.start)}</time>
    {entry.end > entry.start && <><span>to</span><time dateTime={new Date(entry.end).toISOString()}>{nextDay ? 'End of day' : clock.format(entry.end)}</time></>}
  </span>;
}

export function Timeline({ day, ...cardProps }) {
  return <>
    <div className="schedule-timeline" aria-label="Daily timeline">
      {day.rows.map(entry => {
        if (entry.type === 'now') return <CurrentTime key="current-time" entry={entry}/>;
        const tone = entry.type === 'booking' ? bookingTone(entry.booking, cardProps.now) : 'free';
        return <div className={entry.currentTime ? 'schedule-gap-with-now' : undefined} key={entry.booking?.id ?? 'gap-' + entry.start}>
          <div className={'schedule-timeline-row ' + entry.type}>
            <TimeRail entry={entry}/><i className={'schedule-marker ' + tone} aria-hidden="true">{tone === 'complete' && <BrandIcon name="check"/>}</i>
            {entry.type === 'booking'
              ? <BookingTile {...cardProps} booking={entry.booking} time={entry.time}
                  concurrent={entry.concurrent} outsideAvailability={entry.outsideAvailability}/>
              : <GapCard gap={entry}/>}
          </div>
          {entry.currentTime && <CurrentTime entry={entry.currentTime}/>}
        </div>;
      })}
    </div>
    {day.unscheduled.length > 0 && <section className="schedule-list">
      <h3>Time to confirm</h3>
      {day.unscheduled.map(booking => <BookingTile key={booking.id} {...cardProps} booking={booking} time={bookingTime(booking)}/>)}
    </section>}
  </>;
}

function ScheduleEmpty({ helper, work, showRequests }) {
  const unavailable = work?.kind === 'unavailable';
  return <section className="schedule-empty">
    <BrandVisual context="schedule"/>
    <h3>{helper ? 'No bookings for this day' : 'No services scheduled'}</h3>
    <p>{helper ? (unavailable ? 'You’re unavailable on this day.' : 'Your confirmed bookings will appear here.') : 'Your upcoming services will appear here.'}</p>
    {helper && unavailable ? <Link className="schedule-action" to="/helper/rates">Manage Availability</Link>
      : helper ? <button className="schedule-action" type="button" onClick={showRequests}>View Requests</button>
        : <Link className="schedule-action" to="/services">Find a Helper</Link>}
  </section>;
}

function DaySchedule({ day, date, showRequests, ...cardProps }) {
  const helper = cardProps.role === 'helper';
  const noun = helper ? 'booking' : 'service';
  const selected = parseDate(date);
  return <>
    <header className="schedule-day-heading">
      <h2>{weekdayLabel.format(selected)}, {dateLabel.format(selected)}</h2>
      <span className="schedule-count"><BrandIcon name="calendar"/>{day.count} {noun}{day.count === 1 ? '' : 's'}</span>
    </header>
    {day.count === 0 && <ScheduleEmpty helper={helper} work={day.work} showRequests={showRequests}/>}
    {(day.count > 0 || helper || day.rows.some(row => row.type === 'now' || row.currentTime)) &&
      <Timeline day={day.count === 0 && !helper
        ? { ...day, rows: day.rows.flatMap(row => row.currentTime ? [row.currentTime] : row.type === 'now' ? [row] : []) }
        : day} {...cardProps}/>}
  </>;
}

function Requests({ bookings, filter, selectFilter, ...cardProps }) {
  const helper = cardProps.role === 'helper';
  const records = scheduleHistory(bookings, filter, cardProps.now);
  return <>
    <div className="schedule-filters" role="group" aria-label="Booking status">
      {scheduleFilters.map(value => <button key={value} type="button" aria-pressed={filter === value} onClick={() => selectFilter(value)}>{value === 'Requests' ? 'Pending' : value}</button>)}
    </div>
    <header className="schedule-day-heading"><h2>{filter === 'Requests' ? helper ? 'Received requests' : 'Sent requests' : filter + (helper ? ' bookings' : ' services')}</h2>
      <span className="schedule-count">{records.length}</span></header>
    {records.length ? <div className="schedule-list">{records.map(booking =>
      <BookingTile key={booking.id} {...cardProps} booking={booking} time={bookingTime(booking)} showDate/>)}</div>
      : <section className="schedule-empty"><BrandVisual context="booking"/><h3>{filter === 'Requests' ? 'No pending requests' : 'No ' + filter.toLowerCase() + ' bookings'}</h3></section>}
  </>;
}

export default function SchedulePage() {
  const app = useApp(), { search } = useLocation(), [, setSearch] = useSearchParams();
  const reduced = useReducedMotion();
  const now = useScheduleClock(), today = dateKey(now), role = app.workflow.role;
  const bookings = role === 'helper' ? getHelperBookings(app.bookings, app.workflow.helper) : app.bookings;
  const view = scheduleView(search, today);
  const cardProps = { role, now, returnPath: '/schedule' + search };
  const selectDay = date => setSearch({ date });
  const selectFilter = tab => setSearch({ date: view.date, tab });
  const selectSegment = segment => {
    if (segment === view.segment) return;
    if (segment === 'schedule') selectDay(view.date);
    else selectFilter('Requests');
  };
  const day = buildScheduleDay(bookings, view.date, { now, helper: role === 'helper' ? app.workflow.helper : undefined });

  return <main className="schedule-page">
    <ScheduleWeek selected={view.date} today={today} bookings={bookings} selectDay={selectDay}/>
    <ScheduleSegments active={view.segment} select={selectSegment}/>
    <motion.section key={view.segment === 'schedule' ? view.date : view.filter} className="schedule-content"
      initial={reduced ? false : { opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduced ? 0 : .22, ease }}>
      {view.segment === 'schedule'
        ? <DaySchedule {...cardProps} day={day} date={view.date} showRequests={() => selectFilter('Requests')}/>
        : <Requests {...cardProps} bookings={bookings} filter={view.filter} selectFilter={selectFilter}/>}
    </motion.section>
  </main>;
}
