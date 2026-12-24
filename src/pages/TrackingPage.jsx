import React from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/ScreenContext.jsx';
import { BrandIcon } from '../components/BrandVisual.jsx';
import MonitoringVisitCard from '../components/MonitoringVisitCard.jsx';
import { t } from '../data/messages.js';
import { getMonitoringVisit } from '../data/monitoring.js';
import { helperDirectory } from '../data/workflow.js';
import '../styles/tracking.css';

const steps = ['Request sent', 'Helper accepted', 'Visit confirmed', 'Service started', 'Service completed'];

export default function TrackingPage() {
  const app = useApp();
  const visit = getMonitoringVisit(app, helperDirectory);

  return <main className="tracking-page" aria-label={t('Service tracking')}>
    <MonitoringVisitCard visit={visit} tracking />
    <section className="tracking-progress-card" aria-labelledby="tracking-progress-heading">
      <h2 id="tracking-progress-heading">{t('Service progress')}</h2>
      <div className="tracking-progress-body">
        <ol className="tracking-timeline">
          {steps.map((label, index) => {
            const done = index < visit.progressIndex || (index === 4 && visit.progressIndex === 4);
            const current = index === visit.progressIndex;
            return <li key={label} className={done ? 'is-done' : current ? 'is-current' : 'is-upcoming'} aria-current={current ? 'step' : undefined}>
              <span className="tracking-step-dot" aria-hidden="true">{done && <BrandIcon name="check" />}</span>
              <span>{t(label)}</span>
            </li>;
          })}
        </ol>
        <img className="tracking-room-vignette" src="/assets/15e62.png" alt="" />
      </div>
    </section>
    <Link className="tracking-home-card" to="/monitoring/cameras">
      <img src="/assets/948ba.png" alt="" />
      <span><strong>{t('At your home')}</strong><small>{t('Explore rooms')}</small></span>
      <span className="tracking-home-arrow"><BrandIcon name="arrow" /></span>
    </Link>
    <details className="tracking-end-card">
      <summary>
        <img src="/assets/cleaning-bucket.webp" alt="" />
        <span><strong>{t('Planned end')}</strong><small><bdi>{t(visit.endLabel)}</bdi></small></span>
        <BrandIcon name="arrow" />
      </summary>
      <p>{t('Scheduled start')} · <bdi>{t(visit.startLabel)}</bdi>{visit.dateLabel && <> · {t(visit.dateLabel)}</>}</p>
      {visit.bookingId != null && <Link to={'/flow/bookings/' + encodeURIComponent(visit.bookingId)}>{t('Booking details')} <BrandIcon name="chevron" /></Link>}
    </details>
  </main>;
}
