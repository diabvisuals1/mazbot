import { isBookingExpired } from './bookingState.js';

export const helperHomePath = '/helper/home';
export const registeredHelperId = 'registered-helper';

export function isAssignedHelper(booking, helper) {
  if (!helper.name) return false;
  if (booking.helperId) return booking.helperId === (helper.id || registeredHelperId);
  const bookedName = booking.helper?.trim().toLowerCase();
  return [helper.name, ...(helper.previousNames || [])].some(name => name.trim().toLowerCase() === bookedName);
}

export function getHelperBookings(bookings, helper) {
  return bookings.filter(booking => isAssignedHelper(booking, helper));
}

export function getHelperBooking(bookings, helper, id) {
  if (id == null) return undefined;
  return bookings.find(booking => String(booking.id) === String(id) && isAssignedHelper(booking, helper));
}

export function helperConversationPath(booking) {
  return '/chats/conversation?' + new URLSearchParams({ booking: booking.id });
}

export function getHelperConversation(bookings, helper, search) {
  return getHelperBooking(bookings, helper, new URLSearchParams(search).get('booking'));
}

export function getHelperSupportReports(reports, bookings, helper) {
  return reports.filter(report => {
    if (report.bookingId == null) return report.submittedBy === 'helper';
    return (report.submittedBy == null || report.submittedBy === 'helper') &&
      Boolean(getHelperBooking(bookings, helper, report.bookingId));
  });
}

export function helperThreadKey(booking) {
  return 'booking:' + booking.id;
}

export function getHelperUnread(messages, chatMeta, booking) {
  const key = helperThreadKey(booking);
  const thread = messages[key] || [];
  const readThrough = chatMeta.helperReadThrough?.[key];
  const lastReadIndex = thread.findIndex(message => message.id === readThrough);
  return thread.slice(lastReadIndex + 1).filter(message => message.sender === 'owner').length;
}

const bookingGroups = {
  'Changes proposed': 'Requests',
  Requested: 'Requests',
  Accepted: 'Upcoming',
  'Agreement signed': 'Upcoming',
  'Summary ready': 'Upcoming',
  Confirmed: 'Upcoming',
  Trial: 'Active',
  Active: 'Active',
  'Issue reported': 'Active',
  'Completion pending': 'Active',
  Completed: 'Completed',
  Reviewed: 'Completed',
};

export function helperBookingStatus(booking) {
  return isBookingExpired(booking) ? 'Expired' : booking.status;
}

export function helperBookingGroup(booking) {
  return bookingGroups[helperBookingStatus(booking)] || 'Cancelled';
}

export function getServiceEarnings(booking) {
  return Math.max(0, Math.min(Number(booking.price) || 0, (Number(booking.paid) || 0) - (Number(booking.equipmentTotal) || 0)));
}

export function appointmentFits(booking, terms, bookings, helper) {
  if (!isAssignedHelper(booking, helper)) return true;
  const { date, time } = terms;
  const start = new Date(date + 'T' + time).getTime();
  const hours = Number(terms.hours ?? booking.requirements?.hours ?? 2);
  const end = start + hours * 3_600_000;
  const day = new Date(date + 'T12:00:00').getDay();
  const { workWindow, unavailableDates = [], days } = helper;
  if (!Number.isFinite(start) || !Number.isFinite(end) || hours <= 0 || unavailableDates.includes(date) ||
      (helper.availabilityType === 'dates' ? !helper.availableDates?.includes(date) : days && !days.includes(day))) return false;
  if (workWindow?.start && (time < workWindow.start || end > new Date(date + 'T' + workWindow.end).getTime())) return false;
  return !getHelperBookings(bookings, helper).some(other => {
    if (other.id === booking.id || !['Accepted', 'Agreement signed', 'Summary ready', 'Confirmed', 'Trial', 'Active', 'Issue reported', 'Completion pending'].includes(other.status)) return false;
    const otherStart = new Date(other.date + 'T' + other.time).getTime();
    return start < otherStart + Number(other.requirements?.hours ?? other.hours ?? 2) * 3_600_000 && otherStart < end;
  });
}

export function verificationState(value) {
  if (['Verified', 'Reviewed in preview'].includes(value)) return 'Verified';
  if (['Pending review', 'Under review'].includes(value)) return 'Under review';
  if (['More documents required', 'Additional information required'].includes(value)) return 'Additional information required';
  if (value === 'Verification unsuccessful') return value;
  return 'Not submitted';
}

export function updateProfessionalProfile(workflow, changes, fallbackImage) {
  const helper = { ...workflow.helper, ...changes };
  if (workflow.helper.name && helper.name !== workflow.helper.name) {
    helper.previousNames = [...new Set([workflow.helper.name, ...(helper.previousNames || [])])];
  }
  const id = helper.id || registeredHelperId;
  const original = workflow.team.find(member => member.id === id);
  if (!helper.ready) return { ...workflow, helper };
  const record = {
    ...original,
    id,
    name: helper.name,
    services: helper.services,
    price: helper.rate,
    serviceRates: helper.serviceRates,
    days: helper.days || [0, 1, 2, 3, 4],
    workWindow: helper.workWindow,
    availabilityType: helper.availabilityType,
    availableDates: helper.availableDates,
    unavailableDates: helper.unavailableDates || [],
    experience: helper.experience,
    bio: helper.bio,
    verification: verificationState(helper.verification),
    image: changes.avatar === '' ? '' : helper.avatar || original?.image || fallbackImage,
    location: helper.area || original?.location,
    rating: original?.rating || 0,
    active: helper.available ?? original?.active ?? true,
  };
  return { ...workflow, helper, team: [...workflow.team.filter(member => member.id !== id), record] };
}

export const normalizeService = s => ({ Chef:'Cooking', Gardener:'Gardening', Nurse:'Nursing', Driver:'Driving', BabySitter:'Nanny', Cleaner:'Cleaning' }[s] || s);
export function serviceRate(helper, service) {
  return helper?.serviceRates?.[normalizeService(service)] || { amount: helper?.price, unit: 'day' };
}
export const canDiscoverHelper = helper => !helper.companyId || (helper.published === true && verificationState(helper.verification) === 'Verified');

export function publicHelperProfile(helper) {
  const { id, name, image, services, price, serviceRates, days, workWindow, unavailableDates,
    availableDates, availabilityType, experience, bio, location, rating, active, jobs, languages,
    verification, companyId, published } = helper;
  return { id, name, image, services, price, serviceRates, days, workWindow, unavailableDates,
    availableDates, availabilityType, experience, bio, location, rating, active, jobs, languages,
    verification, companyId, published };
}

export function matchesHelper(h, filters) {
  const service = normalizeService(filters.service || 'Cleaning');
  const { amount, unit } = serviceRate(h, service);
  const price = Number(amount) * (unit === 'hour' ? Number(filters.hours || 2) : 1);
  const days = h.days || [0,1,2,3,4,5,6];
  const budget = filters.budget == null || filters.budget === '' ? Infinity : Number(filters.budget);
  return canDiscoverHelper(h) && h.active !== false && (h.services || []).some(entry => normalizeService(entry) === service) &&
    price <= budget && price >= Number(filters.minBudget || 0) && Number(h.rating || 0) >= Number(filters.rating || 0) &&
    (h.availabilityType === 'dates' || !filters.days?.length || filters.days.every(day => days.includes(day))) &&
    (!filters.date || (!h.unavailableDates?.includes(filters.date) && (h.availabilityType === 'dates'
      ? h.availableDates?.includes(filters.date) : days.includes(new Date(filters.date + 'T12:00:00').getDay()))));
}
