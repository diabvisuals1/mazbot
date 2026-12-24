import React, { lazy, Suspense, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useApp } from '../context/ScreenContext.jsx';
import { inlineDirection, t } from '../data/messages.js';
import { useDockAction } from '../motion/dock.jsx';
import { authPaths } from '../data/roleAccess.js';
import { agentArtwork } from '../data/assistant.js';
import Dialog from './Dialog.jsx';
import '../styles/floating-assistant.css';

const AssistantChat = lazy(() => import('../pages/AssistantChat.jsx'));
// Reading down the page moves the assistant to the edge. Scrolling back up brings it out again.
function useScrolledAway(resetKey) {
  const [away, setAway] = useState(false);
  useEffect(() => {
    setAway(false);
    const host = document.querySelector('.device > .app-scroll');
    if (!host) return;
    let last = host.scrollTop, settled = performance.now() + 500;
    const scroll = () => {
      const top = host.scrollTop, moved = top - last;
      if (performance.now() < settled) { last = top; return; }
      if (top < 24) setAway(false);
      else if (Math.abs(moved) > 14) setAway(moved > 0);
      else return;
      last = top;
    };
    host.addEventListener('scroll', scroll, { passive: true });
    return () => host.removeEventListener('scroll', scroll);
  }, [resetKey]);
  return away;
}

export default function FloatingAssistant() {
  const app = useApp();
  const { pathname, key } = useLocation();
  const [openFor, setOpenFor] = useState(null);
  const reduced = useReducedMotion();
  const scope = [...authPaths, '/complete-profile', '/roles'].includes(pathname) ? 'guest' : app.workflow.role;
  const open = openFor?.key === key && openFor?.scope === scope && !app.modal;
  const close = () => setOpenFor(null);
  const composing = pathname === '/chats/conversation' || /^\/flow\/(?:team-)?message\//.test(pathname);
  const busyDock = useDockAction() !== null, scrolledAway = useScrolledAway(pathname);
  const tucked = !open && (busyDock || scrolledAway || composing || Boolean(app.cameraPreview));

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
      aria-haspopup="dialog" aria-expanded={open} data-tucked={tucked || undefined}
      initial={false} animate={{ x: tucked ? 50 * inlineDirection() : 0, rotate: tucked && !reduced ? -18 * inlineDirection() : 0 }}
      transition={reduced ? { duration: 0 } : { type: 'spring', visualDuration: .38, bounce: .2 }} whileTap={reduced ? undefined : { scale: .93 }}
      onClick={() => setOpenFor({ key, scope })}>
      <span className="assistant-orb" aria-hidden="true">
        <img src={agentArtwork} alt="" draggable="false" />
        {!reduced && <>
          <img src="/assets/assistant/orb-wink.webp" alt="" draggable="false" />
          <img src="/assets/assistant/orb-delight.webp" alt="" draggable="false" />
        </>}
      </span>
    </motion.button>
    <AnimatePresence>{open && <div key="assistant" className="floating-assistant-layer">
      <Dialog title={t('Mazbot AI')} sheet className="assistant-popover" onClose={close}>
        <Suspense fallback={<p role="status">{t('Loading…')}</p>}>
          <AssistantChat key={scope} scope={scope} onNavigate={close} />
        </Suspense>
      </Dialog>
    </div>}</AnimatePresence>
  </>;
}
