import { t } from "../data/messages.js";
import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { useNavigate } from 'react-router-dom';
import { BrandVisual, BrandIcon } from './BrandVisual.jsx';
import { Button } from './Primitives.jsx';
import { getPersonaNotifications } from '../data/personaNotifications.js';
import { roleRouteRedirect } from '../data/roleAccess.js';
import { localDate } from '../data/workflow.js';

export default function NotificationScreen({ app, onClose }) {
  const go = useNavigate(), reduced = useReducedMotion();
  const items = getPersonaNotifications(app, localDate()).filter(item => {
    const target = new URL(item.to, 'https://mazbot.local');
    return !roleRouteRedirect(target, app.workflow, app.bookings);
  });

  return (
    <motion.div className="notification-content" initial={reduced ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }} transition={{ duration: reduced ? 0 : .22, delay: reduced ? 0 : .12 }}>
      {items.length ? <>
        <p className="notification-section-title">{t("Recent activity")}</p>
        <div className="notification-list">
          {items.map(item => <button className="notification-item" key={item.key} onClick={() => { onClose(); go(item.to); }}>
            <BrandVisual context={item.visual}/>
            <span><strong>{t(item.title)}</strong><small>{t(item.detail)}</small></span>
            <BrandIcon name="chevron"/>
          </button>)}
        </div>
      </> : <div className="notification-empty">
        <BrandVisual context="notifications"/>
        <h2>{t("You're all caught up")}</h2>
        <p>{t("New activity will show here.")}</p>
        <Button secondary onClick={onClose}>{t("Back to MAZBOT")}</Button>
      </div>}
    </motion.div>
  );
}
