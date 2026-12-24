import React, { useEffect, useLayoutEffect, useRef } from 'react';
import { AnimatePresence, motion, useIsPresent, useReducedMotion } from 'motion/react';
import { useNavigationType } from 'react-router-dom';
import { inlineDirection } from '../data/messages.js';
import { captureMorphs, runMorphs } from './morph.js';
import { routeMotion } from './geometry.js';

const distance = { tab: 26, push: 34, back: 34, first: 0 };
const views = {
  enter: ({ kind, direction, reduced }) => ({ opacity: 0, x: reduced ? 0 : distance[kind] * direction * inlineDirection() }),
  rest: ({ reduced }) => ({ opacity: 1, x: 0, transition: {
    x: { type: 'spring', visualDuration: reduced ? 0 : .34, bounce: 0 }, opacity: { duration: reduced ? .1 : .2, delay: reduced ? 0 : .04, ease: 'linear' },
  } }),
  leave: ({ kind, direction, reduced }) => ({ opacity: 0, x: reduced ? 0 : -distance[kind] * .5 * direction * inlineDirection(),
    transition: { duration: reduced ? .06 : .13, ease: [.4, 0, 1, 1] } }),
};

function RouteView({ children, ...props }) {
  const present = useIsPresent();
  return <motion.div className="route-view" inert={!present} data-exiting={present ? undefined : ''} {...props}>{children}</motion.div>;
}

// Holds the outgoing and incoming screens together for the length of the transition.
export default function RouteStage({ scroller, viewKey, path, locationKey, tabs, backIntent, children }) {
  const reduced = useReducedMotion(), popped = useNavigationType() === 'POP';
  const route = useRef({ viewKey: null, visit: 0, motion: { kind: 'first', direction: 0 } });
  const saved = useRef(new Map()), lastTop = useRef(0), shown = useRef(null);

  if (route.current.viewKey !== viewKey) {
    // Each visit is its own view: returning to a screen that is still leaving would strand the other leaving ones.
    route.current = { viewKey, visit: route.current.visit + 1, motion: routeMotion({ from: route.current.viewKey, to: viewKey, back: backIntent.current || popped, tabs }) };
  }
  const custom = { ...route.current.motion, reduced };

  useEffect(() => {
    const host = scroller.current, device = host.closest('.device');
    const remember = () => { lastTop.current = host.scrollTop; };
    const capture = event => {
      if (event.type === 'keydown' && event.key !== 'Enter' && event.key !== ' ') return;
      captureMorphs(event.target);
    };
    host.addEventListener('scroll', remember, { passive: true });
    device.addEventListener('click', capture, true);
    device.addEventListener('keydown', capture, true);
    return () => {
      host.removeEventListener('scroll', remember);
      device.removeEventListener('click', capture, true);
      device.removeEventListener('keydown', capture, true);
    };
  }, [scroller]);

  useLayoutEffect(() => {
    const host = scroller.current, previous = shown.current, { kind } = route.current.motion;
    shown.current = { path, viewKey, locationKey };
    backIntent.current = false;
    if (!previous || previous.locationKey === locationKey) return;
    let stopRestoring;
    if (previous.viewKey !== viewKey) {
      saved.current.set(previous.path, lastTop.current);
      const target = kind === 'back' ? saved.current.get(path) || 0 : 0;
      // Hold the outgoing screen where the user left it while the scroller moves underneath.
      for (const view of host.querySelectorAll(':scope > .route-view')) {
        if (view.hasAttribute('data-exiting')) view.style.top = (Number.parseFloat(view.style.top) || 0) + target - lastTop.current + 'px';
        else view.style.top = '';
      }
      host.scrollTo({ top: target, behavior: 'instant' });
      lastTop.current = target;
      if (target && host.scrollTop < target - 1) stopRestoring = restoreScroll(host, target);
    }
    runMorphs({ onlyPicked: kind === 'tab' });
    return stopRestoring;
  }, [path, viewKey, locationKey, scroller, backIntent]);

  return <AnimatePresence custom={custom}>
    <RouteView key={route.current.visit} custom={custom} variants={views} initial="enter" animate="rest" exit="leave">{children}</RouteView>
  </AnimatePresence>;
}

// Content that finishes measuring after the first paint can be shorter than the saved position.
function restoreScroll(host, target) {
  let frame, tries = 0;
  const stop = () => { cancelAnimationFrame(frame); host.removeEventListener('pointerdown', stop); host.removeEventListener('wheel', stop); };
  const step = () => {
    host.scrollTo({ top: target, behavior: 'instant' });
    if (host.scrollTop < target - 1 && ++tries < 40) frame = requestAnimationFrame(step);
    else stop();
  };
  host.addEventListener('pointerdown', stop, { passive: true });
  host.addEventListener('wheel', stop, { passive: true });
  frame = requestAnimationFrame(step);
  return stop;
}
