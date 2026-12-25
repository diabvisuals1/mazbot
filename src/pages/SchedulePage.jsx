import { dateFormatter, numberFormatter } from "../data/language.js";
import { formatHours, formatMinutes, inlineDirection, localDigits, t } from "../data/messages.js";
import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { BrandIcon, BrandVisual } from '../components/BrandVisual.jsx';
import { BookingHelperPortrait } from '../components/HelperPortrait.jsx';
import HomeWeek from '../components/HomeWeek.jsx';
import ScheduleNotes from '../components/ScheduleNotes.jsx';
import { useApp } from '../context/ScreenContext.jsx';
import { getHelperBookings, getServiceEarnings } from '../data/helperDashboard.js';
import {
  buildScheduleDay, bookingTime, countScheduleBookings, dateKey, parseDate, scheduleFilters,
  scheduleGroup, scheduleHistory, scheduleMonthDays, scheduleMonthStart, scheduleStatus, scheduleView, shiftDate, weekStart,
} from '../data/schedule.js';
import '../styles/schedule.css';

const weekdayLabel = dateFormatter('en-GB', { weekday: 'long' });
const dateLabel = dateFormatter('en-GB', { day: 'numeric', month: 'long' });
const dayLabel = dateFormatter('en-GB', { day: 'numeric', month: 'short' });
const monthLabel = dateFormatter('en-GB', { month: 'long', year: 'numeric' });
const shortWeekday = dateFormatter('en-GB', { weekday: 'short' });
const calendarDate = dateFormatter('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const clock = dateFormatter('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
const priceLabel = numberFormatter('en-GB', { maximumFractionDigits: 2 });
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
  const monthToggle = useRef(null);
  const [month, setMonth] = useState(null);
  const start = weekStart(selected);
  const first = parseDate(start);
  const title = monthLabel.format(parseDate(month || selected));
  const moveWeek = weeks => selectDay(shiftDate(selected, weeks * 7));
  const moveCalendar = amount => {
    if (!month) return moveWeek(amount);
    const next = scheduleMonthStart(month, amount);
    if (parseDate(next)) setMonth(next);
  };
  function pickDate(date) {
    setMonth(null);
    selectDay(date);
  }
  return (
    <section className="schedule-week" aria-label={t("Schedule calendar")}>
      <div className="schedule-week-controls">
        <button className="schedule-week-arrow previous" type="button" aria-label={t(month ? "Previous month" : "Previous week")} onClick={() => moveCalendar(-1)}><BrandIcon name="chevron"/></button>
        <button ref={monthToggle} className="schedule-month-toggle" type="button" aria-expanded={!!month} aria-controls={month ? 'schedule-month' : undefined}
          onClick={() => setMonth(month ? null : scheduleMonthStart(selected))}>
          <span aria-live="polite">{title}</span><BrandIcon name="down"/>
        </button>
        <button className="schedule-today" type="button" onClick={() => pickDate(today)} aria-label={t("Go to today")}>{t("Today")}</button>
        <button className="schedule-week-arrow" type="button" aria-label={t(month ? "Next month" : "Next week")} onClick={() => moveCalendar(1)}><BrandIcon name="chevron"/></button>
      </div>
      {month ? <ScheduleMonth month={month} selected={selected} today={today} bookings={bookings} selectDay={date => {
        pickDate(date);
        monthToggle.current?.focus({ preventScroll: true });
      }}/> :
      <motion.div key={start} className="schedule-week-days" initial={reduced ? false : { opacity: 0, y: 3 }} animate={{ opacity: 1, y: 0 }}
        transition={{ duration: reduced ? 0 : .2, ease }}
        onPointerDown={event => { touch.current = event.pointerType === 'touch' ? [event.clientX, event.clientY] : null; }}
        onPointerCancel={() => { touch.current = null; }}
        onPointerUp={event => {
          const origin = touch.current;
          touch.current = null;
          if (!origin) return;
          const x = event.clientX - origin[0], y = event.clientY - origin[1];
          if (Math.abs(x) >= 42 && Math.abs(x) > Math.abs(y) * 1.5) moveWeek(x * inlineDirection() < 0 ? 1 : -1);
        }}>
        <HomeWeek selected={selected} startDate={first} onSelect={selectDay}
          countForDate={day => countScheduleBookings(bookings, day)} maxBookingDots={4}/>
      </motion.div>}
    </section>
  );
}

function ScheduleMonth({ month, selected, today, bookings, selectDay }) {
  const reduced = useReducedMotion();
  const cells = scheduleMonthDays(month);
  const weekdays = Array.from({ length: 7 }, (_, index) => shortWeekday.format(parseDate(shiftDate('2026-01-05', index))));
  return <motion.div id="schedule-month" className="schedule-month" role="group" aria-label={monthLabel.format(parseDate(month))}
    initial={reduced ? false : { opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: reduced ? 0 : .2, ease }}>
    <div className="schedule-month-grid schedule-month-weekdays" aria-hidden="true">
      {weekdays.map((label, index) => <span key={index}>{label}</span>)}
    </div>
    <div className="schedule-month-grid">
      {cells.map(({ date, inMonth }) => {
        const count = countScheduleBookings(bookings, date);
        const day = parseDate(date);
        const label = calendarDate.format(day) + (count ? ' · ' + localDigits(count) + ' ' + t(count === 1 ? 'booking' : 'bookings') : '');
        return <button key={date} type="button" data-in-month={inMonth} aria-label={label}
          aria-current={date === today ? 'date' : undefined} aria-pressed={date === selected} onClick={() => selectDay(date)}>
          {localDigits(day.getDate())}
          <span className="schedule-month-dots" aria-hidden="true">
            {Array.from({ length: Math.min(count, 4) }, (_, index) => <i key={index}/>)}
          </span>
        </button>;
      })}
    </div>
    <p className="schedule-month-key"><i aria-hidden="true"/>{t("Dots mark days with bookings")}</p>
  </motion.div>;
}

function ScheduleSegments({ active, select }) {
  const reduced = useReducedMotion();
  return <div className="schedule-segments" role="group" aria-label={t("Booking view")}>
    {['schedule', 'requests'].map(option => <button key={option} type="button" aria-pressed={active === option} onClick={() => select(option)}>
      {active === option && <motion.span aria-hidden="true" layoutId="schedule-segment-selection" transition={{ duration: reduced ? 0 : .24, ease }} />}
      <strong>{t(option === 'schedule' ? 'Schedule' : 'Requests')}</strong>
    </button>)}
  </div>;
}

function durationLabel(milliseconds) {
  const minutes = Math.floor(milliseconds / 60_000);
  if (minutes < 1) return t('Less than a minute');
  const hours = Math.floor(minutes / 60);
  const remaining = minutes % 60;
  return [hours && formatHours(hours), remaining && formatMinutes(remaining)].filter(Boolean).join(inlineDirection() === -1 ? ' و' : ' ');
}

export function timeRange({ start, end }) {
  if (start == null) return t('Time to confirm');
  if (end == null) return clock.format(start) + ' · ' + t('Duration to confirm');
  const startText = clock.format(start), endText = clock.format(end);
  const sameDate = dateKey(new Date(start)) === dateKey(new Date(end));
  if (inlineDirection() === -1) return startText + ' – ' + endText + (sameDate ? '' : ' ' + t('next day'));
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
        <strong>{t(booking.service || 'Home service')}</strong><span className="schedule-booking-status">{t(status)}</span>
      </span>
      <span className="schedule-booking-line"><BrandIcon name="person"/><bdi>{t(person)}</bdi></span>
      {role==='company' && booking.owner && <span className="schedule-booking-line"><BrandIcon name="person"/><span>{t(booking.owner)}</span></span>}
      {(helper || role==='company') && booking.address && <span className="schedule-booking-line"><BrandIcon name="pin"/><span>{t(booking.address)}</span></span>}
      <span className="schedule-booking-meta">
        <span className="schedule-booking-line"><BrandIcon name="clock"/><span>{t(showDate && date ? dayLabel.format(date) + ' · ' : '')}{t(timeRange(time))}</span></span>
        {showAmount && <span className="schedule-booking-price"><strong>{t("EGP ")}{t(priceLabel.format(payable))}</strong>
          {helper && <small>{t(recorded > 0 ? 'Recorded' : tone === 'complete' ? 'Pending' : 'Expected')}</small>}
        </span>}
      </span>
      {concurrent && <span className="schedule-booking-note">{t(helper ? 'Schedule conflict' : 'Concurrent service')}</span>}
      {outsideAvailability && <span className="schedule-booking-note">{t("Outside availability")}</span>}
    </span>
  </MotionLink>;
}

function GapCard({ gap }) {
  const reduced = useReducedMotion();
  const [open, setOpen] = useState(false);
  const duration = durationLabel(gap.end - gap.start);
  const labels = { free: duration + ' ' + t('free'), available: duration + ' ' + t('available'),
    unavailable: 'Unavailable', outside: 'Outside working hours', unknown: 'Unoccupied time', travel: 'Travel buffer' };
  return <div className="schedule-gap">
    <button type="button" aria-expanded={open} onClick={() => setOpen(value => !value)}>
      <BrandIcon name="pause"/><strong>{t(labels[gap.availability])}</strong>
      <span className="schedule-gap-chevron"><BrandIcon name="chevron"/></span>
    </button>
    <AnimatePresence initial={false}>
      {open && <motion.div className="schedule-gap-details" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }}
        exit={{ height: 0, opacity: 0 }} transition={{ duration: reduced ? 0 : .24, ease }}>
        <p>{t(clock.format(gap.start))} – {t(clock.format(gap.end))}{t(new Date(gap.end).getHours() === 0 ? ' next day' : '')} · {t(duration.toLowerCase())}</p>
      </motion.div>}
    </AnimatePresence>
  </div>;
}

function CurrentTime({ entry }) {
  return <div className="schedule-now">
    <span><b>{t('NOW')}</b><time dateTime={new Date(entry.start).toISOString()}>{clock.format(entry.start)}</time></span>
    <i aria-hidden="true"/>
    <div>{entry.during && <small>{t("During ")}{t(entry.during.length === 1 ? entry.during[0].booking.service || 'service' : 'concurrent services')}</small>}</div>
  </div>;
}

function TimeRail({ entry }) {
  const nextDay = dateKey(new Date(entry.start)) !== dateKey(new Date(entry.end));
  return <span className={'schedule-time ' + (entry.type === 'gap' ? 'muted' : '')}>
    <time dateTime={new Date(entry.start).toISOString()}>{t(clock.format(entry.start))}</time>
    {entry.end > entry.start && <><span>{t("to")}</span><time dateTime={new Date(entry.end).toISOString()}>{t(nextDay ? 'End of day' : clock.format(entry.end))}</time></>}
  </span>;
}

export function Timeline({ day, ...cardProps }) {
  return <>
    <div className="schedule-timeline" aria-label={t("Daily timeline")}>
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
      <h3>{t("Time to confirm")}</h3>
      {day.unscheduled.map(booking => <BookingTile key={booking.id} {...cardProps} booking={booking} time={bookingTime(booking)}/>)}
    </section>}
  </>;
}

function ScheduleEmpty({ helper, work, showRequests }) {
  const unavailable = work?.kind === 'unavailable';
  return <section className="schedule-empty">
    <BrandVisual src="/assets/schedule/calendar.png"/>
    <h3>{t(helper ? 'No bookings for this day' : 'No services scheduled')}</h3>
    <p>{t(helper ? (unavailable ? 'You’re unavailable on this day.' : 'Your confirmed bookings will appear here.') : 'Your upcoming services will appear here.')}</p>
    {helper && unavailable ? <Link className="schedule-action" to="/helper/rates">{t("Manage Availability")}</Link>
      : helper ? <button className="schedule-action" type="button" onClick={showRequests}>{t("View Requests")}</button>
        : <Link className="schedule-action schedule-action--find" to="/services">{t("Find a Helper")}</Link>}
  </section>;
}

function DaySchedule({ day, date, showRequests, ...cardProps }) {
  const helper = cardProps.role === 'helper';
  const noun = helper ? 'booking' : 'service';
  const selected = parseDate(date);
  return <>
    <header className="schedule-day-heading">
      <h2>{weekdayLabel.format(selected)}{inlineDirection() === -1 ? '، ' : ', '}{dateLabel.format(selected)}</h2>
      <span className="schedule-count"><BrandIcon name="calendar"/>{localDigits(day.count)} {t(noun + (day.count === 1 ? '' : 's'))}</span>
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
    <div className="schedule-filters" role="group" aria-label={t("Booking status")}>
      {scheduleFilters.map(value => <button key={value} type="button" aria-pressed={filter === value} onClick={() => selectFilter(value)}>{t(value === 'Requests' ? 'Pending' : value)}</button>)}
    </div>
    <header className="schedule-day-heading"><h2>{t(filter === 'Requests' ? helper ? 'Received requests' : 'Sent requests' : filter + (helper ? ' bookings' : ' services'))}</h2>
      <span className="schedule-count">{t(records.length)}</span></header>
    {records.length ? <div className="schedule-list">{records.map(booking =>
      <BookingTile key={booking.id} {...cardProps} booking={booking} time={bookingTime(booking)} showDate/>)}</div>
      : <section className="schedule-empty"><BrandVisual context="booking"/><h3>{t(filter === 'Requests' ? 'No pending requests' : 'No ' + filter.toLowerCase() + ' bookings')}</h3></section>}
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
        ? <>
          <DaySchedule {...cardProps} day={day} date={view.date} showRequests={() => selectFilter('Requests')}/>
          {role === 'owner' && day.count > 0 && <ScheduleNotes bookings={[
            ...day.rows.filter(row => row.type === 'booking').map(row => row.booking), ...day.unscheduled,
          ]}/>}
        </>
        : <Requests {...cardProps} bookings={bookings} filter={view.filter} selectFilter={selectFilter}/>}
    </motion.section>
  </main>;
}
