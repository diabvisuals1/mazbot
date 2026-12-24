import React, { lazy, Suspense, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { useApp } from '../context/ScreenContext.jsx';
import { t } from '../data/messages.js';
import { authPaths } from '../data/roleAccess.js';
import { agentArtwork } from '../data/assistant.js';
import Dialog from './Dialog.jsx';
import '../styles/floating-assistant.css';

const AssistantChat = lazy(() => import('../pages/AssistantChat.jsx'));
export default function FloatingAssistant() {
  const app = useApp();
  const { pathname, key } = useLocation();
  const [openFor, setOpenFor] = useState(null);
  const reduced = useReducedMotion();
  const scope = [...authPaths, '/complete-profile', '/roles'].includes(pathname) ? 'guest' : app.workflow.role;
  const open = openFor?.key === key && openFor?.scope === scope && !app.modal;
  const close = () => setOpenFor(null);

  useEffect(() => {
    if (!open) return;
    const siblings = [...document.querySelectorAll('.device > :is(.app-scroll, nav, .shared-topbar)')];
    const prior = siblings.map(element => element.inert);
    siblings.forEach(element => { element.inert = true; });
    return () => siblings.forEach((element, index) => { element.inert = prior[index]; });
  }, [open]);

  useEffect(() => {
    setOpenFor(current => current?.key === key && current?.scope === scope && !app.modal ? current : null);
  }, [key, scope, app.modal]);
  const isBeforeLogin = pathname === '/start' || pathname === '/onboarding' || pathname.startsWith('/onboarding/');
  if (isBeforeLogin || pathname === '/flow/assistant' || app.modal) return null;

  return <>
    <motion.button type="button" className="floating-assistant" aria-label={t('AI ASSISTANT')}
      aria-haspopup="dialog" aria-expanded={open} whileTap={reduced ? undefined : { scale: .93 }}
      onClick={() => setOpenFor({ key, scope })}>
      <span className="assistant-orb" aria-hidden="true">
        <img src={agentArtwork} alt="" draggable="false" />
        {!reduced && <>
          <img src="/assets/assistant/orb-wink.webp" alt="" draggable="false" />
          <img src="/assets/assistant/orb-delight.webp" alt="" draggable="false" />
        </>}
      </span>
    </motion.button>
    {open && <div className="floating-assistant-layer">
      <Dialog title={t('Mazbot AI')} sheet className="assistant-popover" onClose={close}>
        <Suspense fallback={<p role="status">{t('Loading…')}</p>}>
          <AssistantChat key={scope} scope={scope} onNavigate={close} />
        </Suspense>
      </Dialog>
    </div>}
  </>;
}
