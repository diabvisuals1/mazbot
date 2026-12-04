import assert from 'node:assert/strict';
import test from 'node:test';
import { bookingHelperPortrait, formerSeifAvatar, profilePortrait, sampleSeifPhoto } from '../src/data/helperPortrait.js';
import { registeredHelperId } from '../src/data/helperDashboard.js';

const directory = [
  { id: 'souad', name: 'Souad Ibrahim', image: '/assets/e91be.png' },
  { id: 'fatma', name: 'Fatma El-Sayed', image: '/assets/8526c.png' },
];

test('booking photos follow the assigned helper and override stale art and snapshots', () => {
  const booking = { helperId: 'fatma', helper: 'Fatma El-Sayed', helperImage: directory[0].image };
  assert.equal(bookingHelperPortrait(booking, {}, directory), directory[1].image);
  const teamPhoto = 'data:image/webp;base64,dGVzdA==';
  const team = [{ id: 'fatma', name: 'Fatma Hassan', image: teamPhoto }];
  assert.equal(bookingHelperPortrait(booking, { team }, directory), teamPhoto);
  assert.equal(bookingHelperPortrait({ helper: 'fatma EL-sayed' }, {}, directory), directory[1].image);
});

test('the Seif prototype upgrades its illustration without replacing an uploaded photo', () => {
  const helper = { name: 'Seif Adel', avatar: formerSeifAvatar, sample: true };
  const booking = { helperId: registeredHelperId, helper: helper.name, sample: true, helperImage: formerSeifAvatar };
  assert.equal(profilePortrait(helper), sampleSeifPhoto);
  assert.equal(bookingHelperPortrait(booking, {}), sampleSeifPhoto);
  assert.equal(bookingHelperPortrait(booking, { helper: { ...helper, avatar: '/uploads/seif.webp' } }), '/uploads/seif.webp');
});

test('an unknown or photo-free helper never borrows a directory portrait', () => {
  assert.equal(bookingHelperPortrait({ helper: 'Unrelated Helper', helperImage: directory[0].image }, {}, directory), '');
  assert.equal(bookingHelperPortrait({ helper: 'Unrelated Helper', helperImage: formerSeifAvatar }, {}, directory), '');
  const team = [{ id: 'private', name: 'Unrelated Helper', image: '' }];
  assert.equal(bookingHelperPortrait({ helperId: 'private', helperImage: '/uploads/removed.jpg' }, { team }, directory), '');
});
