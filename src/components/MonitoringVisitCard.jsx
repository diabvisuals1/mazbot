import React from 'react';
import { useNavigate } from 'react-router-dom';
import { BrandIcon } from './BrandVisual.jsx';
import HelperPortrait from './HelperPortrait.jsx';
import { useApp } from '../context/ScreenContext.jsx';
import { t } from '../data/messages.js';
import '../styles/monitoring-visit.css';

export default function MonitoringVisitCard({ visit, tracking = false }) {
  const app = useApp();
  const navigate = useNavigate();
  const chat = () => app.act({ action: 'chat', person: visit.helperName, bookingId: visit.bookingId });
  const openModal = name => {
    app.setPerson(visit.helperName);
    app.setWorkflow(current => ({ ...current, selectedBooking: visit.bookingId }));
    app.setModal(name);
  };
  const track = () => navigate('/monitoring/tracking');
  const actions = tracking
    ? [['Chat', 'chat', chat], ['Call', 'call', () => openModal('call')], ['Report issue', 'issue', () => openModal('issue')]]
    : [['Track', 'pin', track], ['Call', 'call', () => openModal('call')], ['Chat', 'chat', chat]];

  return <section className={'monitoring-visit' + (tracking ? ' is-tracking' : '')} aria-label={t('Service visit')}>
    <div className="monitoring-visit-summary">
      <div>
        <span className="monitoring-visit-status" data-live={visit.progressIndex === 3}><i aria-hidden="true" />{t(visit.status)}</span>
        <h2>{t(visit.service)}</h2>
        {tracking && <p className="monitoring-visit-name" dir="auto">{t(visit.helperName)}</p>}
        <p className="monitoring-visit-time"><BrandIcon name="clock" />
          <span><bdi>{t(visit.startLabel)}</bdi>{visit.endLabel !== visit.startLabel && <> – <bdi>{t(visit.endLabel)}</bdi></>}</span>
        </p>
      </div>
      <HelperPortrait className="monitoring-visit-avatar" photo={visit.image} name={visit.helperName} alt={t(visit.helperName)} />
    </div>
    <div className="monitoring-visit-actions" role="group" aria-label={t('Visit actions')}>
      {actions.map(([label, icon, activate]) => <button key={label} type="button" onClick={activate}>
        <BrandIcon name={icon} />{t(label)}
      </button>)}
    </div>
  </section>;
}
