import { isBookingExpired } from './bookingState.js';
import { getHelperBookings, occupiesHelperTime } from './helperDashboard.js';
import { bookingTime, dayBounds, helperWorkHours, travelBuffer } from './schedule.js';

const minute = 60_000;
const closed = ['Completed', 'Reviewed', 'Cancelled', 'Declined', 'Request closed', 'Ended', 'Refunded'];

export function bookingStage(booking, now = new Date()) {
  if (booking.status === 'Requested') {
    if (isBookingExpired(booking, now)) return ['Expired', 'Choose a new appointment'];
    return booking.helper || booking.helperId
      ? ['Awaiting helper', 'Helper to respond']
      : ['Awaiting assignment', 'Company to assign a helper'];
  }
  if (booking.status === 'Changes proposed') return ['Negotiation', booking.proposalBy === 'owner' ? 'Helper to review changes' : 'Homeowner to review changes'];
  if (booking.status === 'Accepted') {
    const signed = booking.agreementAccepted || {};
    return ['Agreement', signed.owner ? 'Helper to accept' : signed.helper ? 'Homeowner to accept' : 'Both parties to accept'];
  }
  if (['Agreement signed', 'Summary ready'].includes(booking.status)) return ['Awaiting payment', 'Homeowner to review and confirm'];
  if (booking.status === 'Confirmed') return ['Confirmed', 'Helper to start the service'];
  if (booking.status === 'Active') return ['Active', booking.extensionRequest ? 'Homeowner to review additional time' : 'Helper to update service progress'];
  if (booking.status === 'Trial') return ['Active', 'Homeowner to review the trial'];
  if (booking.status === 'Completion pending') return ['Active', 'Homeowner to confirm completion'];
  if (booking.status === 'Issue reported') return ['Issues', 'Company to review the reported issue'];
  if (booking.status === 'Replacement requested') return ['Issues', 'Company to propose a replacement'];
  if (booking.status === 'Refund review') return ['Issues', 'Company to record a refund decision'];
  if (['Completed', 'Reviewed'].includes(booking.status)) return ['Completed', booking.status === 'Reviewed' ? '' : 'Homeowner can leave a review'];
  return ['Closed', ''];
}

export function dayCapacity(helper, bookings, date, now) {
  const bounds = dayBounds(date);
  const configured = helperWorkHours(date, helper);
  const work = configured.kind === 'working' ? configured : null;
  const buffer = travelBuffer(helper);
  const intervals = getHelperBookings(bookings, helper)
    .filter(booking => occupiesHelperTime(booking) || ['Completed', 'Reviewed'].includes(booking.status))
    .map(booking => ({ booking, ...bookingTime({ ...booking, hours: booking.hours ?? 2 }) }))
    .filter(slot => slot.start != null && slot.end != null && slot.end > bounds.start && slot.start < bounds.end)
    .sort((a, b) => a.start - b.start);
  const conflicts = intervals.filter((slot, index) => intervals.slice(0, index).some(previous => previous.end + buffer > slot.start));
  const free = [];
  let occupied = 0;
  if (work) {
    let cursor = work.start;
    for (const slot of intervals) {
      const start = Math.max(work.start, slot.start - buffer);
      const end = Math.min(work.end, slot.end + buffer);
      if (end <= cursor || start >= work.end) continue;
      if (start > cursor) free.push({ start: cursor, end: start });
      occupied += end - Math.max(start, cursor);
      cursor = end;
    }
    if (cursor < work.end) free.push({ start: cursor, end: work.end });
  }
  const future = now && +now >= bounds.start && +now < bounds.end
    ? free.map(slot => ({ ...slot, start: Math.max(slot.start, +now) })).filter(slot => slot.end > slot.start)
    : free;
  return { kind: configured.kind, work, intervals, conflicts, free: future, occupied, total: work ? work.end - work.start : 0 };
}

export function recordedServiceValue(booking) {
  const refundable = Number(booking.refundAmount) || 0;
  const service = Math.max(0, (Number(booking.paid) || 0) - (Number(booking.equipmentTotal) || 0));
  return Math.max(0, Math.min(Number(booking.price) || 0, service) - refundable);
}

export function bookingMetrics(records) {
  const completed = records.filter(b => ['Completed', 'Reviewed'].includes(b.status));
  const responseMinutes = [], ratings = [];
  let accepted = 0;
  for (const booking of records) {
    const history = booking.history || [];
    if (history.some(entry => entry.event === 'accept' || entry.status === 'Accepted')) accepted++;
    const response = history.find(entry => ['accept','decline','propose'].includes(entry.event) && entry.role !== 'owner');
    const duration = (Date.parse(response?.at) - Date.parse(booking.createdAt)) / minute;
    if (Number.isFinite(duration) && duration >= 0) responseMinutes.push(duration);
    if (Number(booking.review?.rating) > 0) ratings.push(Number(booking.review.rating));
  }
  const average = values => values.length ? values.reduce((sum,value) => sum + value,0) / values.length : null;
  return {
    completed: completed.length,
    active: records.filter(b => !closed.includes(b.status) && occupiesHelperTime(b)).length,
    accepted, cancelled: records.filter(b => b.status === 'Cancelled').length,
    response: average(responseMinutes), satisfaction: average(ratings),
    recorded: records.reduce((sum,b) => sum + recordedServiceValue(b),0),
    expected: records.filter(b => !closed.includes(b.status) && occupiesHelperTime(b))
      .reduce((sum,b) => sum + Math.max(0, Number(b.price) || 0),0),
  };
}
