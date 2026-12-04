import {
  getHelperBookings, getHelperSupportReports, getHelperUnread, helperBookingStatus,
  helperConversationPath, helperThreadKey, verificationState,
} from './helperDashboard.js';

function helperNotifications({ workflow, bookings, messages, chatMeta }, today) {
  const helper = workflow.helper;
  const assigned = getHelperBookings(bookings, helper);
  const items = [];
  const verification = verificationState(helper.verification);
  if (verification !== 'Not submitted') {
    items.push({
      key: 'verification', title: verification, detail: 'Professional verification',
      to: '/helper/verification', visual: 'verification', at: helper.verificationUpdatedAt,
    });
  }

  for (const booking of assigned) {
    const to = '/flow/bookings/' + booking.id;
    const person = booking.owner || 'House owner';
    const at = booking.history?.at(-1)?.at || booking.createdAt;
    const status = helperBookingStatus(booking);
    const title = status === 'Requested' ? 'New booking request' : status;
    items.push({
      key: 'booking-' + booking.id, title: booking.service + ' · ' + title,
      detail: person + ' · ' + (booking.date || 'Booking update'), to, visual: 'booking', at,
    });

    const unread = getHelperUnread(messages, chatMeta, booking);
    if (unread) {
      const latest = messages[helperThreadKey(booking)]?.findLast(message => message.sender === 'owner');
      items.push({
        key: 'message-' + booking.id, title: person,
        detail: unread + ' unread ' + (unread === 1 ? 'message' : 'messages'),
        to: helperConversationPath(booking), visual: 'chat', at: latest?.createdAt || latest?.at || at,
      });
    }

    if (booking.paidAt) {
      items.push({
        key: 'payment-' + booking.id, title: 'Payment recorded', detail: booking.service,
        to: '/helper/earnings', visual: 'payment', at: booking.paidAt,
      });
    }
    if (['Completed', 'Reviewed'].includes(booking.status)) {
      items.push({
        key: 'earnings-' + booking.id, title: 'Earnings updated', detail: booking.service,
        to: '/helper/earnings', visual: 'payment', at: booking.completedAt || at,
      });
    }
    if (booking.review) {
      items.push({
        key: 'review-' + booking.id, title: 'New review', detail: person + ' · ' + booking.service,
        to: '/helper/reviews', visual: 'profile', at,
      });
    }
    if (booking.status === 'Confirmed' && booking.date >= today) {
      items.push({
        key: 'reminder-' + booking.id, title: 'Upcoming service',
        detail: booking.service + ' · ' + booking.date, to, visual: 'booking', at,
      });
    }
  }

  for (const report of getHelperSupportReports(workflow.reports || [], assigned, helper)) {
    items.push({
      key: 'support-' + report.id, title: 'Support request · ' + report.status,
      detail: 'View your support request', to: '/flow/support',
      visual: 'support', at: report.updatedAt || report.createdAt,
    });
  }
  return items.sort((a, b) => (b.at || '').localeCompare(a.at || ''));
}

export function getPersonaNotifications(app, today) {
  if (app.workflow.role === 'helper') return helperNotifications(app, today);
  const bookings = app.bookings.slice(-5).reverse().map(booking => ({
    key: 'booking-' + booking.id, title: booking.service + ' · ' + booking.status,
    detail: (booking.helper || app.person) + ' · ' + (booking.date || 'Booking update'),
    to: '/flow/bookings/' + booking.id, visual: 'booking',
  }));
  const orders = app.workflow.role === 'owner' ? app.workflow.orders.slice(-4).reverse().map(order => ({
    key: 'order-' + order.id, title: 'Order ' + order.status,
    detail: 'Your store order has an update', to: '/orders/' + order.id, visual: 'order',
  })) : [];
  return [...bookings, ...orders];
}
