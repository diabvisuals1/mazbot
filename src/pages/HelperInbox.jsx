import { dateFormatter } from "../data/language.js";
import { t } from "../data/messages.js";
import React from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { useApp } from '../context/ScreenContext.jsx';
import { BrandIcon } from '../components/BrandVisual.jsx';
import HelperPortrait from '../components/HelperPortrait.jsx';
import HelperDashboardIcon from '../components/HelperDashboardIcon.jsx';
import { helperInboxRows } from '../data/helperMessages.js';
import '../styles/helper-inbox.css';

const tabs = [['all','All'], ['owner','Homeowners'], ['company','Company'], ['past','Past']];
const emptyText = {
  all: ['No conversations yet', 'Messages with homeowners and your company will appear here.'],
  owner: ['No homeowner conversations yet', 'Open a booking to get in touch with the homeowner.'],
  company: ['No company conversations yet', 'Company chats appear when you join a team or receive a company booking.'],
  past: ['No past conversations yet', 'Messages from past bookings will appear here.'],
};
const MotionLink = motion.create(Link);
const dateLabel = dateFormatter('en-GB', { day: 'numeric', month: 'short' });
const timeLabel = dateFormatter('en-GB', { hour: 'numeric', minute: '2-digit', hour12: true });

function formatTime(value) {
  if (!value) return '';
  const date = new Date(value.length === 10 ? value + 'T12:00:00' : value);
  if (!Number.isFinite(+date)) return '';
  return value.length > 10 && date.toDateString() === new Date().toDateString() ? timeLabel.format(date) : dateLabel.format(date);
}

export default function HelperInbox({ view, onViewChange }) {
  const app = useApp();
  const reduced = useReducedMotion();
  const { tab, query } = view;
  const setQuery = value => onViewChange({ tab, query: value });
  const chats = helperInboxRows(app, { pastOnly: tab === 'past', query }).filter(chat => tab === 'all' || tab === 'past' || chat.type === tab);
  const [title, description] = query.trim()
    ? ['No matching conversations', 'Try another name or search for a service.'] : emptyText[tab];

  return <main className="helper-inbox" aria-label={t("Messages inbox")}>
    <label className="chat-sheet-search helper-inbox-search">
      <BrandIcon name="search" />
      <input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder={t("Search chats")} aria-label={t("Search conversations")} />
    </label>
    <div className="helper-inbox-tabs" role="group" aria-label={t("Filter conversations")}>
      {tabs.map(([value, label]) => <button type="button" key={value} aria-pressed={tab === value} onClick={() => onViewChange({ tab: value, query })}>{t(label)}</button>)}
    </div>
    {chats.length ? <ul className="helper-inbox-list" aria-label={t("Conversations")}>
      {chats.map(chat => {
        const time = formatTime(chat.at);
        return <li key={chat.key}>
          <MotionLink to={chat.to} className="chat-sheet-row helper-inbox-row" whileTap={reduced ? undefined : { scale: 0.985 }}>
            {chat.type === 'company' && !chat.photo ? <span className="helper-inbox-company-icon"><HelperDashboardIcon name="team" size={23} /></span> :
              <HelperPortrait name={chat.name} photo={chat.photo} loading="lazy" />}
            <span className="helper-inbox-details">
              <strong>{t(chat.name)}</strong>
              <small>{t(chat.context)}</small>
              <span dir="auto" className="helper-inbox-preview">{t(chat.latest ? (chat.latest.sender === 'helper' ? 'You: ' : '') + chat.latest.text : 'Start a conversation')}</span>
            </span>
            <span className="helper-inbox-meta">
              {time && <time dateTime={chat.at}>{t(time)}</time>}
              {chat.unread > 0 && <span className="helper-inbox-unread" aria-label={t(`${chat.unread} unread`)}>{t(chat.unread > 99 ? '99+' : chat.unread)}</span>}
            </span>
          </MotionLink>
        </li>;
      })}
    </ul> : <section className="helper-inbox-empty" aria-live="polite">
      <img src="/assets/helper-home/final/chats.png" alt="" decoding="async" />
      <h2>{t(title)}</h2>
      <p>{t(description)}</p>
      {query.trim() ? <button type="button" onClick={() => setQuery('')}>{t("Clear search")}</button> :
        tab === 'owner' || tab === 'all' ? <Link to="/schedule">{t("View bookings ")}<BrandIcon /></Link> : null}
    </section>}
  </main>;
}
