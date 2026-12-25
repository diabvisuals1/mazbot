import React, { useState } from 'react';
import { useApp } from '../context/ScreenContext.jsx';
import { inlineDirection, localDigits, t } from '../data/messages.js';
import { uid } from '../data/workflow.js';
import { BrandIcon } from './BrandVisual.jsx';
import { BookingHelperPortrait } from './HelperPortrait.jsx';

const empty = { note: '', tasks: [] };

function VisitChecklist({ booking }) {
  const { profile, setProfile } = useApp();
  const key = 'booking:' + booking.id;
  const entry = profile.scheduleNotes?.[key] || empty;
  const [draft, setDraft] = useState('');
  const done = entry.tasks.filter(task => task.done).length;
  const helper = booking.helper || 'Your helper';
  const name = helper.split(' ')[0];
  const noteLabel = inlineDirection() === -1 ? 'ملاحظة لـ ' + t(booking.helper ? name : helper) : 'Note for ' + (booking.helper ? name : helper.toLowerCase());
  const progress = entry.tasks.length === 0 ? t('No tasks yet') : inlineDirection() === -1
    ? `تم ${localDigits(done)} من ${localDigits(entry.tasks.length)}`
    : `${done} of ${entry.tasks.length} done`;

  function update(change) {
    setProfile(current => {
      const all = current.scheduleNotes || {};
      return { ...current, scheduleNotes: { ...all, [key]: change(all[key] || empty) } };
    });
  }

  function addTask(event) {
    event.preventDefault();
    const text = draft.trim();
    if (!text) return;
    const task = { id: uid(), text, done: false };
    update(current => ({ ...current, tasks: [...current.tasks, task] }));
    setDraft('');
  }

  return <>
    <div className="schedule-notes-meta"><bdi>{t(booking.service || 'Home service')}</bdi><span>{t('Saved on this device')}</span></div>
    <label className="schedule-note-label">
      <span>{noteLabel}</span>
      <textarea dir="auto" rows={3} maxLength={1000} value={entry.note} placeholder={t('Anything to remember before the visit?')}
        onChange={event => {
          const note = event.target.value;
          update(current => ({ ...current, note }));
        }} />
    </label>
    <div className="schedule-tasks-heading"><strong>{t('Tasks for the day')}</strong><small aria-live="polite">{progress}</small></div>
    {entry.tasks.length > 0 && <ul className="schedule-tasks">
      {entry.tasks.map(task => <li key={task.id}>
        <label>
          <input type="checkbox" checked={task.done} onChange={event => {
            const checked = event.target.checked;
            update(current => ({ ...current, tasks: current.tasks.map(item => item.id === task.id ? { ...item, done: checked } : item) }));
          }}/>
          <span dir="auto">{task.text}</span>
        </label>
        <button type="button" aria-label={t('Remove task') + ' · ' + task.text}
          onClick={() => update(current => ({ ...current, tasks: current.tasks.filter(item => item.id !== task.id) }))}>
          <BrandIcon name="close"/>
        </button>
      </li>)}
    </ul>}
    <form className="schedule-task-entry" onSubmit={addTask}>
      <input type="text" dir="auto" aria-label={t('New task')} placeholder={t('Add a task…')} value={draft}
        maxLength={140} onChange={event => setDraft(event.target.value)}/>
      <button type="submit" disabled={!draft.trim()}>{t('Add')}</button>
    </form>
  </>;
}

export default function ScheduleNotes({ bookings }) {
  const [selected, setSelected] = useState(null);
  const booking = bookings.find(item => item.id === selected) || bookings[0];
  return <section className="schedule-notes" aria-labelledby="schedule-notes-title">
    <h3 id="schedule-notes-title">{t('Notes & tasks')}</h3>
    {bookings.length > 1 && <div className="schedule-note-bookings" role="group" aria-label={t('Choose a booking')}>
      {bookings.map(item => <button key={item.id} type="button" aria-pressed={item.id === booking.id}
        aria-label={[t(item.helper || 'Your helper'), t(item.service || 'Home service'), t(item.time || '')].filter(Boolean).join(' · ')}
        onClick={() => setSelected(item.id)}>
        <BookingHelperPortrait booking={item}/>
        <span><bdi>{t(item.helper || 'Your helper')}</bdi><small>{t(item.service || 'Home service')}</small></span>
      </button>)}
    </div>}
    <VisitChecklist key={booking.id} booking={booking}/>
  </section>;
}
