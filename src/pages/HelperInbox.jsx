import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../context/ScreenContext.jsx';
import { BrandIcon } from '../components/BrandVisual.jsx';
import HelperDashboardIcon from '../components/HelperDashboardIcon.jsx';
import { getHelperBookings, getHelperUnread, helperThreadKey } from '../data/helperDashboard.js';

export default function HelperInbox() {
  const app = useApp();
  const navigate = useNavigate();
  const bookings = getHelperBookings(app.bookings, app.workflow.helper).reverse();

  function openConversation(booking) {
    app.setPerson(booking.helper);
    app.setWorkflow(current => ({ ...current, selectedBooking: booking.id }));
    navigate('/chats/conversation');
  }

  return <main className="helper-chat-list">
    {bookings.length ? bookings.map(booking => {
      const thread = app.messages[helperThreadKey(booking)] || [];
      const unread = getHelperUnread(app.messages, app.chatMeta, booking);
      return <button key={booking.id} className="helper-requests" type="button" onClick={() => openConversation(booking)}>
        <span className="helper-requests-icon"><HelperDashboardIcon name="chat" size={17} /></span>
        <span><strong>{booking.owner || 'Home owner'} · {booking.service}</strong><small>{thread.at(-1)?.text || booking.date}</small></span>
        {unread ? <span>{unread} unread</span> : <BrandIcon />}
      </button>;
    }) : <section className="helper-chat-empty">
      <h2>No conversations yet</h2>
      <p>Chats with homeowners will appear with your booking requests.</p>
      <Link to="/helper/requests">View job requests →</Link>
    </section>}
  </main>;
}
