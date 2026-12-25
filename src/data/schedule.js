import { isBookingExpired } from './bookingState.js';

const minute = 60_000;
const hour = 60 * minute;
export const travelBuffer = helper => Math.max(0, Math.min(180, Number(helper?.travelBufferMinutes) || 0)) * minute;
const scheduledStatuses = new Set(['Confirmed', 'Active', 'Trial', 'Issue reported', 'Completion pending', 'Completed', 'Reviewed']);
const requestStatuses = new Set(['Requested', 'Changes proposed', 'Accepted', 'Agreement signed', 'Summary ready']);
export const scheduleFilters = ['Requests', 'Upcoming', 'Active', 'Completed', 'Cancelled'];

export function dateKey(date) {
  return [String(date.getFullYear()).padStart(4, '0'), String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0')].join('-');
}

export function parseDate(key) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(key || '')) return null;
  const date = new Date(key + 'T12:00:00');
  return Number.isFinite(+date) && dateKey(date) === key ? date : null;
}

export function shiftDate(key, days) {
  const date = parseDate(key);
  date.setDate(date.getDate() + days);
  return dateKey(date);
}

export function weekStart(key) {
  return shiftDate(key, -((parseDate(key).getDay() + 6) % 7));
}

export function scheduleMonthStart(key, offset = 0) {
  const month = parseDate(key);
  month.setDate(1);
  month.setMonth(month.getMonth() + offset);
  return dateKey(month);
}

export function scheduleMonthDays(key) {
  const month = scheduleMonthStart(key);
  const first = parseDate(month);
  const offset = (first.getDay() + 6) % 7;
  const last = new Date(first);
  last.setMonth(first.getMonth() + 1, 0);
  const cells = Math.ceil((offset + last.getDate()) / 7) * 7;
  return Array.from({ length: cells }, (_, index) => {
    const date = shiftDate(month, index - offset);
    return { date, inMonth: date.slice(0, 7) === month.slice(0, 7) };
  }).filter(cell => parseDate(cell.date));
}

export function scheduleView(search, today) {
  const query = new URLSearchParams(search);
  const selected = query.get('date');
  const filter = scheduleFilters.find(value => value.toLowerCase() === query.get('tab')?.toLowerCase());
  return { date: parseDate(selected) ? selected : today, segment: filter ? 'requests' : 'schedule', filter: filter || 'Requests' };
}

function atTime(day, time) {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time || '')) return null;
  const date = new Date(day);
  const [hours, minutes] = time.split(':').map(Number);
  date.setHours(hours, minutes, 0, 0);
  return +date;
}

export function bookingTime(booking) {
  const day = parseDate(booking.date ?? booking.requirements?.date);
  const start = day && atTime(day, booking.time ?? booking.requirements?.time);
  if (start == null) return { start: null, end: null };
  const hours = Number(booking.requirements?.hours ?? booking.hours);
  return { start, end: Number.isFinite(hours) && hours > 0 ? start + hours * hour : null };
}

export function scheduleGroup(booking, now = new Date()) {
  if (isBookingExpired(booking, now)) return 'Cancelled';
  if (requestStatuses.has(booking.status)) return 'Requests';
  if (booking.status === 'Confirmed') return 'Upcoming';
  if (booking.status === 'Completed' || booking.status === 'Reviewed') return 'Completed';
  return scheduledStatuses.has(booking.status) ? 'Active' : 'Cancelled';
}

export function scheduleStatus(booking, role, now) {
  if (isBookingExpired(booking, now)) return 'Expired';
  const labels = {
    Requested: role === 'helper' ? 'New request' : 'Awaiting response',
    Accepted: 'Agreement pending',
    'Agreement signed': 'Payment pending',
    'Summary ready': 'Payment pending',
    Confirmed: 'Upcoming',
    Active: 'In progress',
    'Completion pending': 'Awaiting confirmation',
    Reviewed: 'Completed',
  };
  return labels[booking.status] || booking.status || 'Status pending';
}

export function scheduleHistory(bookings, filter, now) {
  return bookings.filter(booking => scheduleGroup(booking, now) === filter)
    .sort((a, b) => {
      if (filter === 'Upcoming') return (bookingTime(a).start ?? Infinity) - (bookingTime(b).start ?? Infinity);
      const latest = booking => booking.history?.at(-1)?.at || booking.createdAt || booking.date || '';
      return latest(b).localeCompare(latest(a));
    });
}

export function helperWorkHours(key, profile, { ignorePause = false } = {}) {
  const day = parseDate(key);
  if (!day) return { kind: 'unknown' };
  const outsideAvailability = profile.availabilityType === 'dates'
    ? !profile.availableDates?.includes(key)
    : profile.days && !profile.days.includes(day.getDay());
  const onLeave = profile.leavePeriods?.some(period => period.start <= key && key <= period.end);
  if ((!ignorePause && (profile.available === false || profile.active === false ||
    (profile.unavailableUntil && key <= profile.unavailableUntil))) || profile.unavailableDates?.includes(key) || onLeave || outsideAvailability) {
    return { kind: 'unavailable' };
  }
  const start = atTime(day, profile.workWindow?.start);
  const end = atTime(day, profile.workWindow?.end);
  return start != null && end != null && end > start ? { kind: 'working', start, end } : { kind: 'unknown' };
}

export function dayBounds(key) {
  const start = parseDate(key);
  const end = new Date(start);
  start.setHours(0, 0, 0, 0);
  end.setDate(end.getDate() + 1);
  end.setHours(0, 0, 0, 0);
  return { start: +start, end: +end };
}

function dayBookings(bookings, key, bounds) {
  const occupied = [];
  const unscheduled = [];
  for (const booking of bookings) {
    if (!scheduledStatuses.has(booking.status)) continue;
    const time = bookingTime(booking);
    if (time.start == null) {
      if ((booking.date ?? booking.requirements?.date) === key) unscheduled.push(booking);
      continue;
    }
    if (time.start >= bounds.end || (time.end ?? time.start) < bounds.start ||
        (time.end === bounds.start && time.start !== bounds.start)) continue;
    const start = Math.max(time.start, bounds.start);
    const end = Math.min(time.end ?? time.start, bounds.end);
    occupied.push({ type: 'booking', booking, time, start, end });
  }
  occupied.sort((a, b) => a.start - b.start || a.time.start - b.time.start);
  return { occupied, unscheduled };
}

export function countScheduleBookings(bookings, key) {
  const { occupied, unscheduled } = dayBookings(bookings, key, dayBounds(key));
  return occupied.length + unscheduled.length;
}

export function buildScheduleDay(bookings, key, { helper, now = new Date() } = {}) {
  const bounds = dayBounds(key);
  const { occupied, unscheduled } = dayBookings(bookings, key, bounds);
  const work = helper ? helperWorkHours(key, helper) : { kind: 'free' };
  const buffer = travelBuffer(helper);
  const rows = [];
  function addGap(start, end, beforeAppointment = false, afterAppointment = false) {
    if (end <= start) return;
    const add = (from, to, availability) => {
      if (to > from) rows.push({ type: 'gap', start: from, end: to, availability });
    };
    if (work.kind === 'working') {
      add(start, Math.min(end, work.start), 'outside');
      const from = Math.max(start, work.start), to = Math.min(end, work.end);
      const bufferEnd = afterAppointment ? Math.min(to, Math.max(from,start+buffer)) : from;
      const bufferStart = beforeAppointment ? Math.max(bufferEnd, Math.min(to,end-buffer)) : to;
      add(from,bufferEnd,'travel');
      add(bufferEnd,bufferStart,'available');
      add(bufferStart,to,'travel');
      add(Math.max(start, work.end), end, 'outside');
    } else {
      add(start, end, work.kind);
    }
  }

  let occupiedUntil = bounds.start;
  occupied.forEach((entry, index) => {
    addGap(occupiedUntil, entry.start, true, index>0);
    const concurrent = entry.end > entry.start && ((index>0 && entry.start < occupiedUntil+buffer) ||
      occupied.slice(index + 1).some(next => next.start < entry.end+buffer && next.end > next.start));
    rows.push({
      ...entry, concurrent,
      outsideAvailability: helper && (work.kind === 'unavailable' ||
        (work.kind === 'working' && (entry.start < work.start || entry.end > work.end))),
    });
    occupiedUntil = Math.max(occupiedUntil, entry.end);
  });
  addGap(occupiedUntil,bounds.end,false,occupied.length>0);

  if (+now >= bounds.start && +now < bounds.end) {
    const time = Math.floor(+now / minute) * minute;
    const ongoing = occupied.filter(entry => entry.start <= time && entry.end > time);
    const marker = { type: 'now', start: time, during: ongoing.length ? ongoing : null };
    const gapIndex = rows.findIndex(row => row.type === 'gap' && row.start < time && time < row.end);
    if (gapIndex >= 0 && !ongoing.length) {
      rows[gapIndex].currentTime = marker;
    } else {
      const next = rows.findIndex(row => row.start > time || (row.start === time && row.type === 'gap'));
      rows.splice(next < 0 ? rows.length : next, 0, marker);
    }
  }

  return { rows, unscheduled, work, count: occupied.length + unscheduled.length };
}
