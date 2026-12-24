import { isBookingExpired } from './bookingState.js';
import { bookingTime, helperWorkHours, parseDate, travelBuffer } from './schedule.js';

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
    if (report.bookingId == null) return report.submittedBy === 'helper' &&
      (report.helperId || registeredHelperId) === (helper.id || registeredHelperId);
    const booking=getHelperBooking(bookings,helper,report.bookingId);
    return Boolean(booking) && (report.submittedBy == null || report.submittedBy === 'helper') &&
      (report.helperId ? report.helperId===(helper.id||registeredHelperId) : !booking.replacementAssignment);
  });
}

export function helperThreadKey(booking) {
  return 'booking:' + booking.id + (booking.replacementAssignment && booking.helperId ? ':helper:' + booking.helperId : '');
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

export const occupiesHelperTime = booking => ['Accepted','Agreement signed','Summary ready','Confirmed','Trial','Active','Issue reported','Completion pending'].includes(booking.status);

export function appointmentFits(booking, terms, bookings, helper) {
  if (!isAssignedHelper(booking, helper)) return true;
  if (!terms) return false;
  const date = terms.date ?? booking.date;
  const hours = terms.hours ?? booking.requirements?.hours ?? booking.hours ?? 2;
  const { start, end } = bookingTime({ date, time: terms.time ?? booking.time, hours });
  if (start == null || end == null) return false;
  const existingTerms = occupiesHelperTime(booking) && date === booking.date && (terms.time ?? booking.time) === booking.time &&
    Number(hours) === Number(booking.requirements?.hours ?? booking.hours ?? 2);
  const work = helperWorkHours(date, helper, { ignorePause: existingTerms });
  // Existing commitments can still be fulfilled after availability settings change.
  if (!existingTerms && (work.kind === 'unavailable' || (work.kind === 'working' && (start < work.start || end > work.end)))) return false;
  const buffer = travelBuffer(helper);
  return !getHelperBookings(bookings, helper).some(other => {
    if (other.id === booking.id || !occupiesHelperTime(other)) return false;
    const slot = bookingTime({ ...other, hours: other.requirements?.hours ?? other.hours ?? 2 });
    return slot.start != null && start < slot.end + buffer && slot.start - buffer < end;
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
    leavePeriods: helper.leavePeriods,
    unavailableUntil: helper.unavailableUntil,
    travelBufferMinutes: helper.travelBufferMinutes,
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

export const nationalityKey = value => String(value ?? '').trim().normalize('NFC').toLowerCase();

export function publicHelperProfile(helper) {
  const { id, name, image, services, price, serviceRates, days, workWindow, unavailableDates,
    availableDates, availabilityType, leavePeriods, unavailableUntil, travelBufferMinutes, serviceAreas, experience, bio, location, rating, active, jobs, languages,
    verification, companyId, published } = helper;
  return { id, name, image, services, price, serviceRates, days, workWindow, unavailableDates,
    availableDates, availabilityType, leavePeriods, unavailableUntil, travelBufferMinutes, serviceAreas, experience, bio, location, rating, active, jobs, languages,
    verification, companyId, published };
}

export function matchesHelper(h, filters) {
  const service = normalizeService(filters.service || 'Cleaning');
  const { amount, unit } = serviceRate(h, service);
  const price = Number(amount) * (unit === 'hour' ? Number(filters.hours || 2) : 1);
  const days = h.days || [0,1,2,3,4,5,6];
  const budget = filters.budget == null || filters.budget === '' ? Infinity : Number(filters.budget);
  return canDiscoverHelper(h) && h.active !== false && coversServiceArea(h,filters.address) && (h.services || []).some(entry => normalizeService(entry) === service) &&
    (!nationalityKey(filters.nationality) || nationalityKey(h.nationality) === nationalityKey(filters.nationality)) &&
    price <= budget && price >= Number(filters.minBudget || 0) && Number(h.rating || 0) >= Number(filters.rating || 0) &&
    (h.availabilityType === 'dates' || !filters.days?.length || filters.days.every(day => days.includes(day))) &&
    (!filters.date || (parseDate(filters.date) &&
      (filters.time ? appointmentFits({ helper: h.name, helperId: h.id }, filters, [], h) :
        helperWorkHours(filters.date, h).kind !== 'unavailable')));
}

export function coversServiceArea(helper, address) {
  if (!address || !helper.serviceAreas?.length) return true;
  const location=String(address).toLowerCase();
  return helper.serviceAreas.some(area=>location.includes(area.toLowerCase()));
}
