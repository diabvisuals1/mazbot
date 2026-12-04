import { companyChannel, companyMessagePath, teamChannel, unreadOperationalMessages } from './bookingMessages.js';
import { getHelperBookings, getHelperUnread, helperBookingGroup, helperConversationPath, helperThreadKey } from './helperDashboard.js';

function ownerKey(booking) {
  if (booking.ownerId != null) return 'owner:' + booking.ownerId;
  return 'legacy:' + (booking.owner?.trim().toLowerCase() || booking.id);
}

function ownerIdentity(booking, profile) {
  const isProfile = booking.ownerId != null && profile?.id != null && String(booking.ownerId) === String(profile.id);
  return { name: (isProfile && profile.name) || booking.owner || 'Homeowner',
    photo: (isProfile && profile.avatar) || booking.ownerAvatar };
}

function bookingChat(app, booking) {
  const messages = app.messages[helperThreadKey(booking)] || [];
  const group = helperBookingGroup(booking);
  const past = group === 'Completed' || group === 'Cancelled';
  if (!messages.length && (group === 'Requests' || group === 'Cancelled')) return null;
  return {
    booking, ...ownerIdentity(booking, app.profile), key: ownerKey(booking), past,
    unread: getHelperUnread(app.messages, app.chatMeta, booking), latest: messages.at(-1),
    to: helperConversationPath(booking),
  };
}

function messageTime({ latest, booking }) {
  return latest?.createdAt || latest?.at || booking?.history?.at(-1)?.at || booking?.createdAt || booking?.date || '';
}

const newestFirst = (left, right) => messageTime(right).localeCompare(messageTime(left));

export function helperOwnerConversations(app, booking) {
  return getHelperBookings(app.bookings, app.workflow.helper)
    .filter(other => ownerKey(other) === ownerKey(booking))
    .map(other => bookingChat(app, other))
    .filter(Boolean)
    .sort(newestFirst);
}

export function helperInboxRows(app, { pastOnly = false, query = '' } = {}) {
  const bookings = getHelperBookings(app.bookings, app.workflow.helper);
  const term = query.trim().toLowerCase();
  const matches = (...parts) => !term || parts.filter(Boolean).join(' ').toLowerCase().includes(term);
  const contacts = new Map();
  for (const booking of bookings) {
    const chat = bookingChat(app, booking);
    if (!chat || (pastOnly && !chat.past) || !matches(chat.name, booking.service, chat.latest?.text, chat.past ? 'Past booking' : 'Homeowner')) continue;
    if (!contacts.has(chat.key)) contacts.set(chat.key, []);
    contacts.get(chat.key).push(chat);
  }

  const rows = [...contacts.values()].map(chats => {
    chats.sort(newestFirst);
    const preview = chats.find(chat => chat.unread) || chats[0];
    return { ...preview, type: 'owner', context: preview.past ? 'Past booking' : 'Homeowner',
      unread: chats.reduce((sum, chat) => sum + chat.unread, 0),
    };
  });

  const team = teamChannel(app.workflow);
  const teamLatest = team && app.messages[team.key]?.at(-1);
  if (team && !pastOnly && matches(team.label, 'Your company', teamLatest?.text)) {
    rows.push({ ...team, name: team.label, type: 'company', context: 'Your company', latest: teamLatest,
      unread: unreadOperationalMessages(app.messages, app.chatMeta, 'helper', team.key) });
  }
  for (const booking of bookings) {
    const channel = companyChannel(booking, app.workflow, 'helper');
    if (!channel) continue;
    const latest = app.messages[channel.key]?.at(-1);
    const past = ['Completed', 'Cancelled'].includes(helperBookingGroup(booking));
    if ((pastOnly && !past) || (!latest && (team || past)) || !matches(channel.label, booking.service, latest?.text)) continue;
    rows.push({ ...channel, name: channel.label, type: 'company', context: booking.service, booking, latest,
      to: companyMessagePath(booking, 'helper'), unread: unreadOperationalMessages(app.messages, app.chatMeta, 'helper', channel.key) });
  }

  return rows.sort(newestFirst).map(row => ({ ...row, at: messageTime(row) }));
}
