import React from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { t } from '../data/messages.js';

// "Add" grows into a quantity stepper. The add button itself stays put, so repeat taps and focus carry on.
export default function StoreAdd({ name, quantity, onAdd, onRemove }) {
  const reduced = useReducedMotion(), active = quantity > 0;
  const slide = { duration: reduced ? 0 : .22, ease: [.22, 1, .36, 1] };
  return <div className="store-add" data-active={active}>
    <AnimatePresence initial={false}>
      {active && <motion.span key="count" className="store-add-count" initial={{ opacity: 0, scale: .7 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: .7 }} transition={slide}>
        <button type="button" aria-label={t('Decrease quantity') + ' · ' + t(name)} onClick={onRemove}>−</button>
        <output aria-live="polite"><motion.span key={quantity} initial={{ y: reduced ? 0 : 7, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={slide}>{t(quantity)}</motion.span></output>
      </motion.span>}
    </AnimatePresence>
    <button type="button" className="store-add-plus" aria-label={t(active ? 'Increase quantity' : 'Add to cart') + ' · ' + t(name)} onClick={onAdd}>
      <motion.span key={active ? 'plus' : 'add'} initial={reduced ? false : { opacity: 0, scale: .8 }} animate={{ opacity: 1, scale: 1 }} transition={slide}>{active ? '+' : t('Add +')}</motion.span>
    </button>
  </div>;
}
