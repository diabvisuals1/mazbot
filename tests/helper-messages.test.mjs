import assert from 'node:assert/strict';
import test from 'node:test';
import { companyChannel, operationalUpdates, teamChannel, teamMessagePath } from '../src/data/bookingMessages.js';
import { helperInboxRows, helperOwnerConversations } from '../src/data/helperMessages.js';
import { roleRouteRedirect } from '../src/data/roleAccess.js';

const helper = { id: 'h:1', name: 'Seif' };
const workflow = { role: 'helper', helper, company: { id: 'palm', name: 'Palm House Services' }, team: [
  { ...helper, companyId: 'palm' }, { id: 'h2', name: 'Souad', companyId: 'palm' },
  { id: 'outside', name: 'Outside', companyId: 'independent' },
] };
const booking = (id, details = {}) => ({ id, helperId: helper.id, helper: helper.name, ownerId: 'o1', owner: 'Mariam Hassan',
  service: 'Cleaning', status: 'Active', date: '2026-12-04', ...details });
const message = (id, sender, day) => ({ id, sender, text: id, createdAt: `2026-12-${day}T12:00:00.000Z` });

test('the inbox keeps active and past conversations under the known owner while preserving independent booking histories', () => {
  const current = booking('current');
  const past = booking('past', { status: 'Completed' });
  const unrelatedOwner = booking('different', { ownerId: 'o2' });
  const app = { workflow, bookings: [current, past, unrelatedOwner, booking('unassigned', { helperId: 'h2' }),
    booking('closed', { status: 'Declined' })], messages: {
    'booking:current': [message('Current message', 'helper', '04')],
    'booking:past': [message('Earlier visit', 'owner', '01')],
    'booking:unassigned': [message('Private', 'owner', '04')],
  }, chatMeta: {}, profile: { id: 'o1', name: 'Mariam Hassan', avatar: '/uploads/mariam.webp' } };

  const owners = helperInboxRows(app).filter(row => row.type === 'owner');
  assert.equal(owners.length, 2);
  const mariam = owners.find(row => row.key === 'owner:o1');
  assert.equal(mariam.to, '/chats/conversation?booking=past');
  assert.equal(mariam.latest.text, 'Earlier visit');
  assert.equal(mariam.unread, 1);
  assert.equal(mariam.photo, '/uploads/mariam.webp');
  assert.equal(owners.find(row => row.key === 'owner:o2').photo, undefined);
  assert.deepEqual(helperOwnerConversations(app, past).map(chat => chat.booking.id), ['current', 'past']);
  assert.deepEqual(helperInboxRows(app, { pastOnly: true }).map(chat => chat.booking.id), ['past']);
  assert.deepEqual(helperInboxRows(app, { query: 'Current message' }).map(chat => chat.booking.id), ['current']);
});

test('company chat shares a team thread with the selected helper and keeps booking discussions separate', () => {
  const company = { ...workflow, role: 'company' };
  const direct = teamChannel(workflow);
  assert.equal(direct.label, 'Palm House Services');
  assert.equal(direct.key, teamChannel(company, helper.id).key);
  assert.equal(teamChannel(company, helper.id).label, 'Seif');
  assert.equal(teamChannel(company, 'outside'), null);
  assert.equal(teamChannel({ ...workflow, team: [{ ...helper }] }), null);
  assert.equal(roleRouteRedirect({ pathname: direct.to }, workflow), null);
  assert.equal(roleRouteRedirect({ pathname: direct.to }, company), null);
  assert.equal(roleRouteRedirect({ pathname: direct.to }, { ...workflow, role: 'owner' }), '/');
  assert.equal(roleRouteRedirect({ pathname: teamMessagePath('h2') }, workflow), '/chats');

  const companyBooking = booking('team-booking', { companyId: 'palm' });
  const coordination = companyChannel(companyBooking, workflow, 'helper');
  assert.notEqual(coordination.key, direct.key);
  const app = { workflow, bookings: [companyBooking], messages: {
    [direct.key]: [message('Team update', 'company', '02'), message('Thanks', 'helper', '03')],
    [coordination.key]: [message('Booking update', 'company', '04')],
  }, chatMeta: {} };
  assert.deepEqual(helperInboxRows(app).filter(row => row.type === 'company').map(row => row.unread), [1, 1]);
  assert.ok(operationalUpdates(app).some(item => item.to === direct.to));
  const read = { ...app, chatMeta: { operationalRead: { helper: { [direct.key]: 'Thanks' } } } };
  assert.ok(!operationalUpdates(read).some(item => item.to === direct.to));
  assert.ok(operationalUpdates(read).some(item => item.to.includes('team-booking')));
});
