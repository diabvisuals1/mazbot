import catalog from './catalog.json';
import { featuredHelpers } from './featuredHelpers.js';
import { registeredHelperId } from './helperDashboard.js';

export const services = ['Cleaning', 'Housekeeping', 'Gardening', 'Dog walking', 'House management', 'Driving', 'Cooking', 'Nursing', 'Caretaking', 'Nanny'];
export const roleNames = { owner: 'House Owner', helper: 'House Helper', company: 'Company' };
export { roleHomes } from './roleAccess.js';
export const initialWorkflow = {
  role: 'owner', onboarded: false, authenticated: false, phone: '', verified: false,
  helper: { name: '', services: ['Cleaning'], experience: 0, rate: 400, documents: [], verification: 'Not submitted' },
  company: { name: '', registration: '', documents: [], verification: 'Not submitted' },
  requirements: { service: 'Cleaning', notes: '', hours: 4, trial: false, date: '', time: '10:00', address: '', budget: 600 },
  selectedBooking: null, applications: [], jobs: [], orders: [], reviews: [], team: [], devices: [
    { id: 'living', name: 'Living Room', online: true }, { id: 'entrance', name: 'Entrance', online: true },
    { id: 'kitchen', name: 'Kitchen', online: true }, { id: 'bedroom', name: 'Bedroom', online: false }
  ], cameraAlerts: true, reports: [],
};
const legacyDirectory = Object.entries(catalog.helpers).filter(([id]) => Number(id.split(':')[1]) < 1594)
  .filter(([, h], i, arr) => arr.findIndex(([, a]) => a.name === h.name) === i)
  .map(([id, h], i) => ({ ...h, id, services: [...new Set([services[i % services.length], 'Cleaning'])], days: [0,1,2,3,4], experience: i + 2, jobs: 24 + i * 13, location: ['Giza', 'Nasr City', 'New Cairo'][i % 3] }));
export const topHelpers = featuredHelpers.map(helper => ({
  ...legacyDirectory.find(entry => entry.id === helper.legacyId), ...helper,
}));
export const helperDirectory = [
  ...topHelpers,
  ...topHelpers.map(helper => ({ ...helper, id: helper.legacyId, canonicalId: helper.id })),
  ...legacyDirectory.filter(entry => !topHelpers.some(helper => helper.legacyId === entry.id)),
];

export function discoveryHelpers(workflow) {
  const team = workflow.team || [];
  const featured = topHelpers.map(helper => {
    const member = team.find(entry => entry.id === helper.id);
    if (!member) return helper;
    return Object.hasOwn(member, 'nationality') ? member : { ...member, nationality: helper.nationality };
  });
  const extra = team.filter(member => !topHelpers.some(helper => helper.id === member.id) &&
    !(member.id === registeredHelperId && workflow.helper?.sample && !member.companyId));
  return [...featured, ...extra];
}
export function localDate(value = new Date()) { const d = new Date(value); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; }
export const uid = () => globalThis.crypto?.randomUUID?.() || String(Date.now()) + Math.random().toString(16).slice(2);
export { matchesHelper, normalizeService, serviceRate } from './helperDashboard.js';
export { transitions, transitionBooking } from './bookingState.js';
