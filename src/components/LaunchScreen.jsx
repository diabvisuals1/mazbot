import React, { useEffect, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import "./launch-screen.css";

const art = ["watering-plant", "steering-wheel", "cleaning-logo", "frying-pan"];
const duration = 7.5;
const assetPath = "/assets/loading/";

// The percentage layers in the four Figma frames share these reveal times.
const percentTimes = [
  0, 0.0014, 0.0014, 0.0078, 0.0143, 0.021, 0.0277, 0.0346, 0.0416, 0.0487,
  0.0559, 0.0633, 0.0707, 0.0783, 0.0861, 0.094, 0.102, 0.1103, 0.1187, 0.1273,
  0.1362, 0.1453, 0.1547, 0.1644, 0.1744, 0.1849, 0.1959, 0.2076, 0.22, 0.2336,
  0.2486, 0.2662, 0.289, 0.3531, 0.3821, 0.3999, 0.4139, 0.4258, 0.4363, 0.4459,
  0.4548, 0.4631, 0.471, 0.4785, 0.4857, 0.4926, 0.4994, 0.506, 0.5124, 0.5188,
  0.525, 0.5312, 0.5373, 0.5434, 0.5495, 0.5556, 0.5617, 0.5679, 0.5741, 0.5804,
  0.5869, 0.5934, 0.6002, 0.6071, 0.6142, 0.6217, 0.6295, 0.6378, 0.6465, 0.656,
  0.6664, 0.6781, 0.6917, 0.7087, 0.7347, 0.769, 0.7749, 0.7809, 0.787, 0.7933,
  0.7996, 0.8062, 0.8128, 0.8196, 0.8265, 0.8336, 0.8409, 0.8483, 0.856, 0.8639,
  0.872, 0.8805, 0.8893, 0.8985, 0.9082, 0.9185, 0.9296, 0.9419, 0.9559, 0.9734,
];

const bezier = [0.5, 0, 0.5, 1];
const full = [0, 1, 0, 1, 0, 1, 0, 1, 1];
const delayed = [0, 0, 1, 0, 1, 0, 1, 0, 1, 1];
const ornaments = [
  { position: "mint", src: "mint-star.svg", times: [0, .1075, .2408, .3743, .5075, .6408, .774, .9075, 1], scale: delayed.slice(0, 9), lead: true, useRadians: true },
  { position: "right", src: "lilac-flower.svg", times: [0, .0269, .1603, .2937, .4269, .5603, .6935, .8269, .9601, 1], scale: delayed, lead: true, hold: true },
  { position: "left", src: "lilac-flower.svg", times: [0, .1333, .2668, .4, .5333, .6665, .8, .9332, 1], scale: full, hold: true },
  { position: "bottom", src: "lilac-flower.svg", times: [0, .0616, .1949, .3284, .4616, .5949, .7281, .8616, .9948, 1], scale: delayed, lead: true, hold: true },
  { position: "peach", src: "peach-star.svg", times: [0, .2667, .5333, .8, 1], scale: [0, 1, 0, 1, 1], hold: true, useRadians: true },
  { position: "lilac", src: "lilac-star.svg", times: [0, .1333, .2668, .4, .5333, .6665, .8, .9332, 1], scale: full, hold: true },
].map(({ position, src, times, scale, lead, hold, useRadians }) => {
  const angle = useRadians ? -2.094395 : -120;
  const rotations = scale.map(value => value === 0 ? angle : 0);
  const timeline = {
    duration, times, repeat: Infinity,
    ease: times.slice(1).map((_, index) => (lead && index === 0) || (hold && index === times.length - 2) ? "linear" : bezier),
  };
  if (!useRadians) {
    return { position, src, props: {
      style: { transformOrigin: "50% 50%" },
      initial: { rotate: angle, scale: 0 },
      animate: { rotate: rotations, scale },
      transition: timeline,
    } };
  }
  return { position, src, props: {
    style: {
      transformOrigin: "0 0",
      transform: "translate(50%, 50%) rotate(calc(var(--launch-rotate, 0) * 1rad)) scale(var(--launch-scale, 1)) translate(-50%, -50%)",
    },
    initial: { "--launch-rotate": angle, "--launch-scale": 0 },
    animate: { "--launch-rotate": rotations, "--launch-scale": scale },
    transition: { "--launch-rotate": timeline, "--launch-scale": timeline },
  } };
});

export function claimLaunchVariant() {
  const key = "mazbot:next-launch-variant";
  try {
    const saved = Number(localStorage.getItem(key));
    const index = Number.isInteger(saved) && saved >= 0 && saved < art.length ? saved : 0;
    localStorage.setItem(key, String((index + 1) % art.length));
    return index;
  } catch {
    return Math.floor(Math.random() * art.length);
  }
}

export default function LaunchScreen({ variant, onComplete }) {
  const reduced = useReducedMotion();
  const [ready, setReady] = useState(false);
  const [percent, setPercent] = useState(0);
  const illustration = art[variant];

  useEffect(() => {
    if (!ready) {
      const timeout = window.setTimeout(onComplete, 3500);
      return () => window.clearTimeout(timeout);
    }
    if (reduced) {
      const timeout = window.setTimeout(onComplete, 650);
      return () => window.clearTimeout(timeout);
    }

    const start = performance.now();
    let frame;
    let index = 0;
    function tick(time) {
      const fraction = (time - start) / (duration * 1000);
      if (fraction >= 1) {
        onComplete();
        return;
      }
      const previous = index;
      while (index < percentTimes.length - 1 && percentTimes[index + 1] <= fraction) index++;
      if (previous !== index) setPercent(index);
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [ready, reduced, onComplete]);

  return (
    <div className="launch-screen" data-variant={illustration}>
      <div className="launch-stage">
        {ornaments.map(({ position, src, props }) => (
          <motion.div key={position} className={`launch-ornament launch-ornament--${position}`}
            {...(reduced ? {} : { ...props, animate: ready ? props.animate : undefined })}>
            <img src={assetPath + src} alt="" />
          </motion.div>
        ))}
        <div className={`launch-art launch-art--${illustration}`}>
          <img src={assetPath + illustration + (reduced ? ".png" : ".gif")} alt=""
            onLoad={() => setReady(true)} onError={onComplete} />
        </div>
        <div className="launch-track" role="progressbar" aria-label="Loading Mazbot"
          aria-valuemin={0} aria-valuemax={100} aria-valuenow={reduced ? undefined : percent}>
          <span style={{ width: `${40 + 208 * percent / 99}px` }} />
        </div>
        <p className="launch-label" aria-hidden="true">Loading</p>
        <p className="launch-percent" aria-hidden="true">{percent}%</p>
      </div>
    </div>
  );
}
