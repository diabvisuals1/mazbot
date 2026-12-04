import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../context/ScreenContext.jsx';
import { BrandIcon } from '../components/BrandVisual.jsx';
import HelperDashboardIcon from '../components/HelperDashboardIcon.jsx';
import { getHelperBookings, getHelperUnread, helperConversationPath, helperThreadKey } from '../data/helperDashboard.js';

export default function HelperInbox() {
  const app = useApp();
  const navigate = useNavigate();
  const bookings = getHelperBookings(app.bookings, app.workflow.helper).reverse();

  return <main className="helper-chat-list">
    {bookings.length ? bookings.map(booking => {
      const thread = app.messages[helperThreadKey(booking)] || [];
      const unread = getHelperUnread(app.messages, app.chatMeta, booking);
      return <button key={booking.id} className="helper-requests" type="button" onClick={() => navigate(helperConversationPath(booking))}>
        <span className="helper-requests-icon"><HelperDashboardIcon name="chat" size={17} /></span>
        <span><strong>{booking.owner || 'Home owner'} · {booking.service}</strong><small>{thread.at(-1)?.text || booking.date}</small></span>
        {unread ? <span>{unread} unread</span> : <BrandIcon />}
      </button>;
    }) : <section className="helper-chat-empty">
      <h2>No messages yet</h2>
      <p>Messages with house owners will appear with your booking requests.</p>
      <Link to="/helper/requests">View booking requests →</Link>
    </section>}
  </main>;
}
