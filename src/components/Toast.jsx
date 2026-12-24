import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { t } from '../data/messages.js';

// Accepts plain text, or { text, action, run } when there is something useful to do next.
export default function Toast({ toast, onDismiss }) {
  const reduced = useReducedMotion();
  const { text, action, run } = typeof toast === 'string' ? { text: toast } : toast;
  return <motion.div className={'toast' + (action ? ' toast--action' : '')} role="status"
    initial={reduced ? { opacity: 0 } : { opacity: 0, y: 26, scale: .9 }}
    animate={{ opacity: 1, y: 0, scale: 1, transition: reduced ? { duration: .1 } : { type: 'spring', visualDuration: .34, bounce: .28 } }}
    exit={{ opacity: 0, y: reduced ? 0 : 14, scale: reduced ? 1 : .95, transition: { duration: .16 } }}>
    <span>{t(text)}</span>
    {action && <button type="button" onClick={() => { onDismiss(); run(); }}>{action}</button>}
  </motion.div>;
}
