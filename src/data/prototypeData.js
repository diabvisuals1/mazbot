import { helperThreadKey, registeredHelperId, updateProfessionalProfile } from './helperDashboard.js';
import { dateKey, shiftDate } from './schedule.js';
import { formerSeifAvatar, isSameHelperName, sampleSeifPhoto } from './helperPortrait.js';
import { featuredHelpers } from './featuredHelpers.js';
import { teamChannel } from './bookingMessages.js';

const storagePrefix = 'mazbot:';
const seedKey = 'prototype-data-v1';
const companyTeamSeedKey = 'prototype-approved-helper-roster-v1';
const helperPhotoSeedKey = 'prototype-helper-photo-v1';
const inboxSeedKey = 'prototype-helper-inbox-v1';
const address = 'Nasr City, Cairo';
const bookingId = key => key + '-sample';

const sampleAssignments = new Map([
  ['todays-clean', ['sample-company-souad', 'Active']],
  ['care-visit', ['sample-company-fatma', 'Confirmed']],
  ['afternoon-visit', ['sample-company-shaimaa', 'Confirmed']],
  ['saturday-visit', ['sample-company-amal', 'Confirmed']],
  ['weekend-request', ['sample-company-eman', 'Requested']],
  ['kitchen-request', ['sample-company-souad', 'Requested']],
].map(([key, [id, status]]) => [bookingId(key), { id, status }]));

function linkCompanySampleBookings(workflow, bookings) {
  if (!workflow.company?.sample || workflow.company.name !== 'Palm House Services') return { workflow, bookings };
  const companyId = workflow.company.id || 'local-company';
  const team = [...(workflow.team || [])];
  for (const { legacyId, ...profile } of featuredHelpers) {
    const index = team.findIndex(member => member.id === profile.id);
    if (index < 0) {
      team.push({ ...profile, companyId, active: true, verification: 'Reviewed in preview', published: true });
    } else {
      const existing = team[index];
      const originalPhoto = ['/assets/8526c.png', '/assets/e91be.png'].includes(existing.image);
      if (existing.companyId === companyId && existing.verification === 'Reviewed in preview' && originalPhoto &&
        isSameHelperName(existing.name, profile.name) && !existing.companyDocuments) {
        team[index] = { ...existing, image: profile.image, published: true };
      }
    }
  }
  const records = bookings.map(booking => {
    const assignment = sampleAssignments.get(booking.id);
    if (!assignment || !booking.sample || booking.assignedAt || booking.assignedBy || booking.status !== assignment.status ||
      (booking.companyId && booking.companyId !== companyId)) return booking;
    const provider = team.find(member => member.id === assignment.id && member.companyId === companyId);
    if (!provider) return booking;
    const knownOriginalHelper = (booking.helperId === registeredHelperId && workflow.helper?.sample &&
      isSameHelperName(booking.helper, 'Seif Adel')) ||
      ((!booking.helperId || booking.helperId === provider.id) && isSameHelperName(booking.helper, provider.name));
    return knownOriginalHelper ? { ...booking, companyId, helperId: provider.id, helper: provider.name, helperImage: provider.image } : booking;
  });
  return { workflow: { ...workflow, team }, bookings: records };
}

function makeBookingSamples(profile, helper, now) {
  const today = dateKey(now);
  const days = offset => shiftDate(today, offset);
  const at = (offset, time) => new Date(days(offset) + 'T' + time).toISOString();
  const cleaning = {
    helper: helper.name, helperId: registeredHelperId, helperImage: helper.avatar,
    service: helper.services?.includes('Cleaning') ? 'Cleaning' : helper.services?.[0] || 'Cleaning',
  };
  const housekeeping = helper.services?.includes('Housekeeping') ? { ...cleaning, service: 'Housekeeping' } : cleaning;
  const souad = { helper: 'Souad Ibrahim', helperImage: '/assets/e91be.png', service: 'Cleaning' };
  const fatma = { helper: 'Fatma El-Sayed', helperImage: '/assets/8526c.png', service: 'Caretaking' };

  function booking(key, provider, day, time, hours, price, notes, status, activityDay, extra = {}) {
    const date = days(day);
    const createdAt = at(Math.min(day, activityDay) - 2, '10:00');
    const activityAt = at(activityDay, activityDay === 0 ? '00:00' : '17:00');
    const expectedPayment = ['Confirmed', 'Active', 'Reviewed'].includes(status);
    const hasAgreement = expectedPayment || status === 'Summary ready';
    const event = { Reviewed: 'review', Confirmed: 'pay', Active: 'start', 'Changes proposed': 'propose',
      Cancelled: 'cancel', 'Summary ready': 'equipment' }[status];
    return {
      id: bookingId(key), sample: true, ownerId: profile.id, owner: profile.name, ...provider,
      date, time, hours, price, address, notes, status, createdAt, agreementVersion: 2,
      requirements: { service: provider.service, date, time, hours, notes, address, budget: price,
        workType: 'One-time', duration: '1 visit' },
      agreementAccepted: hasAgreement ? { owner: createdAt, helper: createdAt } : {},
      ...(expectedPayment && { paid: price, paidAt: createdAt, paymentMethod: 'Card' }),
      ...(status === 'Reviewed' && { completedAt: activityAt }),
      history: [{ status: 'Requested', role: 'owner', at: createdAt },
        ...(event ? [{ event, status, at: activityAt }] : [])],
      ...extra,
    };
  }

  const morningVisitDay = now.getHours() >= 11 ? 0 : -1;
  const requestNotes = 'Please focus on the living room and kitchen. Supplies are ready at home.';
  const bookingList = [
    booking('weekly-clean', housekeeping, -4, '10:00', 2, 400, 'Weekly tidy-up and laundry sorting.', 'Reviewed', -4,
      { review: { rating: 4, text: 'On time, careful, and easy to communicate with.' } }),
    booking('morning-visit', cleaning, morningVisitDay, '09:00', 2, 450, 'Dust the living room and mop the hallway.', 'Reviewed', morningVisitDay,
      { review: { rating: 5, text: 'The living room felt fresh again. Everything was put back in its place.' } }),
    booking('cancelled-visit', cleaning, -1, '13:00', 2, 420, 'Tidy the living room before the weekend.', 'Cancelled', -3),
    booking('care-visit', fatma, 0, '13:45', 1, 550, 'Help with an afternoon meal and home care.', 'Confirmed', -1),
    booking('afternoon-visit', housekeeping, 0, '15:00', 2, 450, 'Freshen up the guest room and change the bed linen.', 'Confirmed', -1),
    booking('saturday-visit', housekeeping, 1, '10:00', 2, 450, 'Organize the linen cupboard and fold the laundry.', 'Confirmed', -1,
      { ownerId: 'sample-owner-omar', owner: 'Omar Adel' }),
    booking('weekend-request', cleaning, 2, '11:00', 3, 520, requestNotes, 'Requested', 0),
    booking('kitchen-request', souad, 3, '10:30', 2, 475, 'Tidy the kitchen after a family lunch.', 'Requested', 0),
    booking('hallway-request', cleaning, 5, '13:00', 2, 480, 'Wipe down the entryway and clean the guest bathroom.', 'Requested', -1,
      { ownerId: 'sample-owner-mariam', owner: 'Mariam Hassan' }),
    booking('new-terms', cleaning, 4, '10:00', 2, 450, 'Hallway and living room only.', 'Changes proposed', -1, {
      proposalBy: 'helper', proposal: { date: days(4), time: '12:00', hours: 2, price: 450,
        terms: 'Hallway and living room only.', changeNote: 'I can arrive at noon that day.' },
    }),
    booking('payment-pending', cleaning, 6, '10:00', 2, 460, 'Dust furniture and clear the dining table.', 'Summary ready', -1),
    booking('todays-clean', cleaning, 0, '11:30', 2, 475, 'Clean the kitchen counters and dust the living room.', 'Active', 0),
  ];

  const conversations = {
    'afternoon-visit': [['owner', 'The spare bed linen is on the chair in the guest room.'],
      ['helper', 'Perfect, I’ll take care of it when I arrive.']],
    'weekend-request': [['owner', 'Hi! Could we do the living room first? We have guests coming later.'],
      ['owner', 'I’ve left the cleaning supplies under the kitchen sink.']],
    'hallway-request': [['owner', 'Would you be able to spend a little extra time on the entryway?']],
    'saturday-visit': [['owner', 'The clean laundry is in the basket by the cupboard.'],
      ['helper', 'Got it. I’ll see you tomorrow morning.']],
    'new-terms': [['owner', 'Would two hours be enough for the hallway and living room?'],
      ['helper', 'Two hours should be enough. I’ve suggested noon in the booking.']],
    'care-visit': [['owner', 'Is 1:45 PM still a good time for the visit?'],
      ['helper', 'Yes, I’ll be there at 1:45 PM.']],
    'kitchen-request': [['owner', 'Could we start with the kitchen counters and the dining table?'],
      ['helper', 'Of course. Thanks for sharing the details.']],
    'todays-clean': [['owner', 'Feel free to start in the kitchen. I’ve cleared the counters.'],
      ['helper', 'Thanks! I’ll move on to the living room after that.']],
  };
  const messages = Object.fromEntries(Object.entries(conversations).map(([key, lines]) => [
    'booking:' + bookingId(key), lines.map(([sender, text], index) => ({
      id: `sample-${key}-${index}`, sender, text, createdAt: at(-1, '16:0' + index),
    })),
  ]));
  return { bookings: bookingList, messages };
}

function sampleHelper(today) {
  return {
    name: 'Seif Adel', avatar: sampleSeifPhoto, area: 'Nasr City', ready: true, available: true,
    bio: 'I help families keep their homes clean, organized, and ready for the week.',
    services: ['Cleaning', 'Housekeeping'], experience: 4, rate: 450,
    skills: 'Deep cleaning, laundry care, and home organization',
    workHistory: 'Regular home visits and one-off cleaning before family gatherings.',
    serviceRates: { Cleaning: { amount: 225, unit: 'hour' }, Housekeeping: { amount: 450, unit: 'day' } },
    days: [0, 1, 2, 3, 4, 5, 6], workWindow: { start: '09:00', end: '18:00' },
    verification: 'Reviewed in preview', verificationUpdatedAt: new Date(shiftDate(today, -9) + 'T12:00').toISOString(),
    sample: true,
  };
}

function sampleOrders(products, profile, today) {
  return ['Blood pressure monitor', 'Ramp'].flatMap((key, index) => {
    const product = products.find(item => item.key === key);
    if (!product) return [];
    const date = shiftDate(today, index === 0 ? -5 : -1);
    return [{
      id: index === 0 ? 'MZ-10482-sample' : 'MZ-10519-sample', sample: true, preview: true,
      name: profile.name, address, items: [{ ...product, quantity: 1 }], total: product.price,
      subtotal: product.price, delivery: 0, payment: 'Cash on delivery',
      status: index === 0 ? 'Delivered' : 'Confirmed', createdAt: new Date(date + 'T12:00').toISOString(),
    }];
  });
}

function inboxSamples(workflow, bookings, messages) {
  const updates = {};
  const past = bookings.find(booking => booking.sample && booking.id === 'weekly-clean-sample' && !booking.replacementAssignment);
  const at = past?.completedAt || past?.createdAt;
  if (at && !Object.hasOwn(messages, helperThreadKey(past))) {
    updates[helperThreadKey(past)] = [
      { id: 'demo-past-thanks', sender: 'owner', text: 'Thanks for today. The laundry is all sorted now!', createdAt: at },
      { id: 'demo-past-reply', sender: 'helper', text: 'Happy to help. See you next time!', createdAt: at },
    ];
  }

  const team = workflow.company?.sample && teamChannel({ ...workflow, role: 'company' }, 'sample-company-souad');
  const visit = bookings.find(booking => booking.sample && booking.id === 'todays-clean-sample' && booking.helperId === 'sample-company-souad');
  const visitAt = visit?.history?.at(-1)?.at || visit?.createdAt;
  if (team && visitAt && !Object.hasOwn(messages, team.key)) {
    updates[team.key] = [{ id: 'demo-team-check-in', sender: 'company', text: 'Hi Souad! Everything is set for today’s visit. Message us here if you need anything.', createdAt: visitAt }];
  }
  return updates;
}

// Initialize the local prototype once, before React reads any persistent state.
export function initializePrototypeData(storage, { initialWorkflow, products = [], now = new Date() }) {
  const read = (key, fallback) => {
    try { return JSON.parse(storage.getItem(storagePrefix + key)) ?? fallback; }
    catch { return fallback; }
  };
  const save = (key, value) => storage.setItem(storagePrefix + key, JSON.stringify(value));
  const seedInbox = () => {
    const messages = read('messages', {});
    const updates = inboxSamples(read('workflow', initialWorkflow), read('bookings', []), messages);
    if (Object.keys(updates).length) save('messages', { ...messages, ...updates });
    save(inboxSeedKey, true);
  };

  try {
    if (storage.getItem(storagePrefix + seedKey)) {
      const existing = read('workflow', initialWorkflow);
      if (!storage.getItem(storagePrefix + companyTeamSeedKey)) {
        const linked = linkCompanySampleBookings(existing, read('bookings', []));
        if (linked.workflow !== existing) {
          save('workflow', linked.workflow);
          save('bookings', linked.bookings);
        }
        const favorites = read('favorites', null);
        if (Array.isArray(favorites)) {
          save('favorites', [...new Set(favorites.map(id => featuredHelpers.find(helper => helper.legacyId === id)?.id || id))]);
        }
        save(companyTeamSeedKey, true);
      }
      if (!storage.getItem(storagePrefix + helperPhotoSeedKey)) {
        const workflow = read('workflow', initialWorkflow);
        const { helper } = workflow;
        if (helper?.sample && isSameHelperName(helper.name, 'Seif Adel') && helper.avatar === formerSeifAvatar) {
          save('workflow', {
            ...workflow, helper: { ...helper, avatar: sampleSeifPhoto },
            team: (workflow.team || []).map(member => member.id === registeredHelperId && member.image === formerSeifAvatar
              ? { ...member, image: sampleSeifPhoto } : member),
          });
        }
        save(helperPhotoSeedKey, true);
      }
      if (!storage.getItem(storagePrefix + inboxSeedKey)) seedInbox();
      return;
    }
    const today = dateKey(now);
    const savedWorkflow = read('workflow', initialWorkflow);
    let workflow = { ...initialWorkflow, ...savedWorkflow };
    const savedProfile = read('profile', null);
    const profile = savedProfile
      ? { ...savedProfile, id: savedProfile.id ?? 'sample-owner' }
      : { id: 'sample-owner', name: 'Diab', area: 'Nasr City', bio: 'Keeping home comfortable, one little thing at a time.' };
    const helper = workflow.helper;
    const hasHelperProfile = helper.name?.trim() || helper.ready || helper.experience > 0 || helper.bio ||
      helper.documents?.length || Object.keys(helper.documentSlots || {}).length || helper.serviceRates || helper.workWindow;
    if (!hasHelperProfile) {
      workflow = updateProfessionalProfile(workflow, sampleHelper(today), sampleSeifPhoto);
    }
    const company = workflow.company;
    if (!company.ready && !company.name && !company.registration && !company.documents?.length && !workflow.jobs.length && !workflow.applications.length) {
      workflow = { ...workflow, company: { ...company, name: 'Palm House Services', area: 'Cairo',
        bio: 'Home cleaning and everyday household support in Cairo.', ready: true, sample: true } };
    }
    if (!workflow.orders.length) workflow = { ...workflow, orders: sampleOrders(products, profile, today) };
    const bookings = read('bookings', []);
    const samples = !bookings.length && workflow.helper.name ? makeBookingSamples(profile, workflow.helper, now) : null;

    const linked = linkCompanySampleBookings(workflow, samples?.bookings || bookings);
    if (!savedProfile || savedProfile.id == null) save('profile', profile);
    save('workflow', linked.workflow);
    if (samples) {
      save('messages', { ...samples.messages, ...read('messages', {}) });
    }
    if (samples || linked.workflow !== workflow) save('bookings', linked.bookings);
    save(seedKey, true);
    save(companyTeamSeedKey, true);
    save(helperPhotoSeedKey, true);
    seedInbox();
  } catch {
    // Storage can be unavailable. The application can still open with its built-in defaults.
  }
}
