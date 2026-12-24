import React, { useLayoutEffect, useRef } from 'react';
import { animate, useMotionValue, useReducedMotion } from 'motion/react';

const lead = { type: 'spring', stiffness: 560, damping: 38, mass: .8 };
const trail = { type: 'spring', stiffness: 300, damping: 30, mass: .9 };

function edges(target, host) {
  let from = 0;
  for (let node = target; node && node !== host; node = node.offsetParent) from += node.offsetLeft;
  return [from, from + target.offsetWidth];
}

// One selection that stretches between targets: the leading edge arrives first and the trailing edge catches up.
// It lives inside the positioned element that holds the targets.
export default function LiquidPill({ selector, watch, className = '', color }) {
  const reduced = useReducedMotion();
  const start = useMotionValue(0), end = useMotionValue(0), pill = useRef(null), placed = useRef(false);

  useLayoutEffect(() => {
    const host = pill.current.parentElement;
    let rest = 0, measured = 0, running = [];
    const draw = () => {
      if (!pill.current || !rest) return;
      const width = Math.max(0, end.get() - start.get());
      pill.current.style.width = width + 'px';
      pill.current.style.transform = `translateX(${start.get()}px) scaleY(${Math.max(.78, 1 - Math.max(0, width / rest - 1) * .1)})`;
    };
    const move = instant => {
      const target = host.querySelector(selector);
      if (!target?.offsetWidth) return;
      const [from, to] = edges(target, host);
      running.forEach(control => control.stop());
      rest = target.offsetWidth;
      measured = host.offsetWidth;
      if (instant || reduced || !placed.current) { start.jump(from); end.jump(to); draw(); running = []; }
      else {
        const forward = from + to > start.get() + end.get();
        running = [animate(start, from, forward ? trail : lead), animate(end, to, forward ? lead : trail)];
      }
      placed.current = true;
    };
    const stops = [start.on('change', draw), end.on('change', draw)];
    move(false);
    const observer = new ResizeObserver(() => { if (host.offsetWidth !== measured) move(true); });
    observer.observe(host);
    return () => { observer.disconnect(); stops.forEach(stop => stop()); running.forEach(control => control.stop()); };
  }, [selector, watch, reduced, start, end]);

  return <span ref={pill} className={('liquid-pill ' + className).trim()} aria-hidden="true" style={{ left: 0, backgroundColor: color }} />;
}
