import assert from 'node:assert/strict';
import test from 'node:test';
import { getHelperBookings, getHelperUnread, getServiceEarnings, helperThreadKey, registeredHelperId } from '../src/data/helperDashboard.js';
import { getOwnerBookings } from '../src/data/ownerBookings.js';
import { getPersonaNotifications } from '../src/data/personaNotifications.js';
import { initializePrototypeData } from '../src/data/prototypeData.js';
import { buildScheduleDay, scheduleHistory } from '../src/data/schedule.js';
import { companyBookings, companyTeam } from '../src/data/companyWorkspace.js';
import { formerSeifAvatar, sampleSeifPhoto } from '../src/data/helperPortrait.js';

const initialWorkflow = {
  role: 'owner', onboarded: false, authenticated: false,
  helper: { name: '', documents: [], verification: 'Not submitted' },
  company: { name: '', documents: [], verification: 'Not submitted' },
  team: [], orders: [], jobs: [], applications: [],
};
const products = ['Blood pressure monitor', 'Ramp'].map(key => ({ key, name: key, price: 300 }));
const now = new Date(2026, 11, 4, 11, 45);
const today = '2026-12-04';

function memoryStorage(initial = {}) {
  const store = new Map();
  const storage = { getItem: key => store.get(key) ?? null, setItem: (key, value) => store.set(key, value) };
  const read = key => JSON.parse(storage.getItem('mazbot:' + key));
  const write = (key, value) => storage.setItem('mazbot:' + key, JSON.stringify(value));
  Object.entries(initial).forEach(([key, value]) => write(key, value));
  return { storage, read, write };
}

test('initial data shares bookings, messages and role-specific events', () => {
  const { storage, read } = memoryStorage();
  initializePrototypeData(storage, { initialWorkflow, products, now });
  const workflow = read('workflow');
  const bookings = read('bookings');
  const owner = getOwnerBookings(bookings, read('profile'));
  const assigned = getHelperBookings(bookings, workflow.helper);
  assert.equal(owner.length, 10);
  assert.equal(assigned.filter(booking => !owner.includes(booking)).length, 1);
  assert.equal(scheduleHistory(assigned, 'Requests', now).length, 3);
  assert.equal(buildScheduleDay(assigned, today, { now }).count, 1);
  assert.equal(assigned.filter(booking => booking.review).reduce((sum, booking) => sum + getServiceEarnings(booking), 0), 850);
  const request = assigned.find(booking => booking.id === 'new-terms-sample');
  assert.ok(owner.includes(request));
  const messages = read('messages');
  assert.equal(messages[helperThreadKey(request)].length, 2);
  const chatMeta = {};
  assert.equal(getHelperUnread(messages, chatMeta, request), 1);
  const helper = getPersonaNotifications({ workflow: { ...workflow, role: 'helper' }, bookings, messages, chatMeta }, today);
  assert.ok(helper.some(item => item.key === 'message-' + request.id));
  assert.ok(!helper.some(item => item.visual === 'order'));
  assert.equal(workflow.orders.length, 2);
  assert.equal(workflow.authenticated, false);
  assert.equal(workflow.onboarded, false);
  assert.equal(workflow.helper.documents.length, 0);
});

test('initial data keeps saved records and never restores removed sample data', () => {
  const profile = { id: 'existing-owner', name: 'Nour' };
  const bookings = [{ id: 'existing-booking', ownerId: profile.id }];
  const messages = { 'booking:existing-booking': [{ id: 'message', text: 'See you tomorrow' }] };
  const workflow = { ...initialWorkflow, role: 'helper', onboarded: true,
    helper: { name: 'Ahmed', ready: false, documents: ['identity.pdf'] }, orders: [{ id: 'existing-order' }] };
  const { storage, read, write } = memoryStorage({ profile, bookings, messages, workflow });
  initializePrototypeData(storage, { initialWorkflow, products, now });
  assert.deepEqual(read('bookings'), bookings);
  assert.deepEqual(read('messages'), messages);
  assert.deepEqual(read('profile'), profile);
  assert.deepEqual(read('workflow').helper, workflow.helper);
  assert.deepEqual(read('workflow').orders, workflow.orders);
  assert.equal(read('workflow').role, 'helper');

  write('bookings', []);
  initializePrototypeData(storage, { initialWorkflow, products, now });
  assert.deepEqual(read('bookings'), []);
});

test('company samples reuse the owner’s booking portraits without changing the appointments', () => {
  const { storage, read } = memoryStorage();
  initializePrototypeData(storage, { initialWorkflow, products, now });
  const workflow = read('workflow');
  const team = companyTeam(workflow);
  assert.deepEqual(team.map(member=>member.image), [
    '/assets/b2a63.png', '/assets/e91be.png', '/assets/8526c.png', '/assets/867ad.png', '/assets/6ceb4.png', '/assets/6a1c3.png',
  ]);
  const scoped = companyBookings(read('bookings'), workflow);
  const care = scoped.find(booking => booking.id === 'care-visit-sample');
  assert.equal(care.helper, 'Fatma El-Sayed');
  assert.equal(care.time, '13:45');
  assert.equal(workflow.team.find(member => member.id === care.helperId).image, care.helperImage);
  assert.deepEqual(getOwnerBookings(read('bookings'), read('profile')).find(booking => booking.id === care.id), care);
  assert.deepEqual(scoped.filter(booking=>booking.date===today).map(booking=>booking.helper), ['Fatma El-Sayed', 'Shaimaa Ali', 'Souad Ibrahim']);
});

test('older prototype data links only the original sample bookings to the sample team', () => {
  const care = { id: 'care-visit-sample', sample: true, helper: 'Fatma El-Sayed', helperImage: '/assets/8526c.png', status:'Confirmed' };
  const other = { ...care, id: 'customer-booking', sample: false };
  const alreadyAssigned = { ...care, id: 'todays-clean-sample', status: 'Active', assignedAt: '2026-12-01' };
  const workflow = { ...initialWorkflow, company: { sample: true, name: 'Palm House Services' } };
  const { storage, read, write } = memoryStorage({ workflow, bookings: [care, other, alreadyAssigned] });
  write('prototype-data-v1', true);
  initializePrototypeData(storage, { initialWorkflow, products, now });
  assert.equal(companyBookings(read('bookings'), read('workflow')).some(booking => booking.id === care.id), true);
  assert.deepEqual(read('bookings')[1], other);
  assert.deepEqual(read('bookings')[2], alreadyAssigned);
  initializePrototypeData(storage, { initialWorkflow, products, now });
  assert.equal(read('workflow').team.length, 6);
});

test('existing sample avatar is upgraded while uploaded photos and bookings are preserved', () => {
  const booking = { id: 'saved', helperId: registeredHelperId, helper: 'Seif Adel', date: today };
  for (const [avatar, expected] of [[formerSeifAvatar, sampleSeifPhoto], ['/uploads/custom.webp', '/uploads/custom.webp']]) {
    const helper = { name: 'Seif Adel', sample: true, avatar };
    const team = [{ id: registeredHelperId, name: helper.name, image: avatar }];
    const { storage, read, write } = memoryStorage({ workflow: { ...initialWorkflow, helper, team }, bookings: [booking] });
    write('prototype-data-v1', true);
    initializePrototypeData(storage, { initialWorkflow, products, now });
    assert.equal(read('workflow').helper.avatar, expected);
    assert.equal(read('workflow').team[0].image, expected);
    assert.deepEqual(read('bookings'), [booking]);
  }
});
