import React from 'react';
import { t } from '../data/messages.js';

export default function LiveInRoomDetails({ requirements }) {
  if (requirements?.workType !== 'Live-in' || (!requirements.roomSetup && !requirements.roomNotes)) return null;
  return <div className="booking-request-summary">
    <strong>{t('Room setup')}</strong>
    {requirements.roomSetup && <p>{t(requirements.roomSetup)}</p>}
    {requirements.roomNotes && <p>{requirements.roomNotes}</p>}
  </div>;
}
