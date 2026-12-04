import { appointmentFits, coversServiceArea, isAssignedHelper, normalizeService, registeredHelperId, verificationState } from './helperDashboard.js';
import { dateKey } from './schedule.js';
import { dayCapacity } from './operations.js';
import { isBookingExpired, transitionBooking } from './bookingState.js';
import { featuredHelpers } from './featuredHelpers.js';

export const companyId = workflow => workflow.company?.id || 'local-company';
const sameName = (a, b) => Boolean(a && b && a.trim().toLowerCase() === b.trim().toLowerCase());
const approvedOrder = new Map(featuredHelpers.map((helper,index)=>[helper.id,index]));
export function companyTeam(workflow) {
  const team=(workflow.team || []).filter(member =>
    (member.companyId || 'local-company') === companyId(workflow) &&
    !(workflow.company?.sample && workflow.helper?.sample && member.id === registeredHelperId && !member.companyId));
  return workflow.company?.sample ? team.sort((a,b)=>(approvedOrder.get(a.id)??approvedOrder.size)-(approvedOrder.get(b.id)??approvedOrder.size)) : team;
}

export function companyHasBooking(booking, workflow) {
  if (booking.companyId) return booking.companyId === companyId(workflow);
  if (companyTeam(workflow).some(member => isAssignedHelper(booking, member))) return true;
  return sameName(booking.assignedBy, workflow.company?.name);
}

export const companyBookings = (bookings, workflow) => bookings.filter(booking => companyHasBooking(booking, workflow));
export const companyRequestStates = ['Requested', 'Changes proposed', 'Accepted', 'Agreement signed', 'Summary ready', 'Replacement requested'];
export const companyActiveStates = ['Confirmed', 'Trial', 'Active', 'Issue reported', 'Completion pending'];
export const companyHistoryStates = ['Completed', 'Reviewed', 'Cancelled', 'Declined', 'Request closed', 'Ended', 'Refund review', 'Refunded'];

export function companyRequestGroup(booking, now = new Date()) {
  if (booking.status === 'Replacement requested') return 'Awaiting assignment';
  if (booking.status === 'Requested' && isBookingExpired(booking, now)) return 'Expired';
  if (booking.status === 'Requested' && !booking.assignedAt) return booking.helperId ? 'New requests' : 'Awaiting assignment';
  return ['Changes proposed', 'Accepted', 'Agreement signed', 'Summary ready'].includes(booking.status) ? 'In review' : 'Assigned';
}

export function memberAvailability(member, bookings, now = new Date()) {
  if (member.active === false) return 'Inactive';
  const capacity = dayCapacity(member, bookings, dateKey(now), now);
  if (capacity.kind === 'unavailable') return 'Unavailable';
  if (capacity.intervals.some(slot => slot.start <= +now && +now < slot.end)) return 'Booked';
  if (capacity.work && !capacity.free.length) return capacity.intervals.length ? 'Booked' : 'Unavailable';
  return 'Available';
}

export function getAssignableHelpers(workflow, booking, bookings, now = new Date()) {
  if (!companyHasBooking(booking, workflow) || !['Requested', 'Replacement requested'].includes(booking.status) || isBookingExpired(booking, now)) return [];
  return companyTeam(workflow).filter(member => member.active !== false &&
    (booking.status !== 'Replacement requested' || !isAssignedHelper(booking, member)) &&
    verificationState(member.verification) === 'Verified' && coversServiceArea(member, booking.address || booking.requirements?.address) &&
    member.services?.some(service => normalizeService(service) === normalizeService(booking.service)) &&
    appointmentFits({ ...booking, helperId: member.id, helper: member.name }, booking, bookings, member))
    .sort((a,b) => dayCapacity(a,bookings,booking.date).intervals.length - dayCapacity(b,bookings,booking.date).intervals.length ||
      (Number(b.experience) || 0) - (Number(a.experience) || 0));
}

export function assignCompanyHelper(workflow, booking, helperId, bookings, now = new Date(), replacement = null) {
  const replacing = booking.status === 'Replacement requested';
  const terms = replacing && replacement ? { ...booking, date:replacement.date, time:replacement.time } : booking;
  if (replacing && !(Date.parse(terms.date + 'T' + terms.time) > +now)) {
    throw new Error('Choose a future time for the replacement.');
  }
  const helper = getAssignableHelpers(workflow, terms, bookings, now).find(member => member.id === helperId);
  if (!helper) throw new Error('This helper is unavailable for this request. Choose another helper.');
  if (booking.assignedAt && booking.helperId === helperId) throw new Error('This helper is already assigned.');
  return transitionBooking(booking, 'assign', 'company', {
    companyId: companyId(workflow), assignedBy: workflow.company?.name, assignedAt: now.toISOString(),
    helperId, helper: helper.name, helperImage: helper.image,
    ...(replacing && {
      agreementVersion: 2, agreementAccepted: {}, agreedAt: null, replacementAssignment: true,
      proposal: null, proposalBy: null,
      date:terms.date, time:terms.time,
      ...(booking.requirements&&{requirements:{...booking.requirements,date:terms.date,time:terms.time}}),
      arrivedAt:null, startedAt:null, completedTasks:[], extensionRequest:null, completionRequestedAt:null,
    }),
  });
}

export function helperWorkspace(workflow) {
  if (workflow.role !== 'helper' || !workflow.helperPreviewId) return workflow;
  const member = companyTeam(workflow).find(item => item.id === workflow.helperPreviewId);
  if (!member) return workflow;
  const { companyDocuments, selfDocuments, selfDocumentSlots, selfVerification, ...profile } = member;
  return { ...workflow, helper: { ...profile, ready: true, rate: member.price, area: member.location,
    avatar: member.image, available: member.active !== false, documents: selfDocuments || [],
    documentSlots: selfDocumentSlots || {}, verification: selfVerification || member.verification } };
}

export function persistHelperWorkspace(previous, next) {
  if (helperWorkspace(previous) === previous) return next;
  // A local role preview edits the selected team record without replacing the primary helper.
  const nextTeam = next.team.map(member => {
    if (member.id !== previous.helperPreviewId) return member;
    const { id, documents, documentSlots, ready, verification, published, ...profile } = next.helper;
    return { ...member, ...profile, image: profile.avatar || member.image, location: profile.area || member.location,
      price: profile.rate ?? member.price, active: profile.available ?? member.active,
      selfDocuments: documents, selfDocumentSlots: documentSlots, selfVerification: verification,
      verification: previous.team.find(item => item.id === id)?.verification ?? member.verification, published: member.published };
  });
  return { ...next, helper: previous.helper, team: nextTeam };
}
