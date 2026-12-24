import React, { useEffect, useRef } from "react";
import { useReducedMotion } from "motion/react";
import { getLanguage } from "../data/language.js";
import { t } from "../data/messages.js";
import "./launch-screen.css";

const variants = [
  "mazbot-loader", "pancake-loader", "water-loader", "car-loader", "stroller-loader",
  "wheelchair-loader", "syringe-loader", "mazbot-loader-2", "water-loader-2",
];

export function claimLaunchVariant() {
  const key = "mazbot:next-launch-variant";
  try {
    const saved = Number(localStorage.getItem(key));
    const index = Number.isInteger(saved) && saved >= 0 && saved < variants.length ? saved : 0;
    localStorage.setItem(key, String((index + 1) % variants.length));
    return index;
  } catch {
    return Math.floor(Math.random() * variants.length);
  }
}

export default function LaunchScreen({ variant, onComplete }) {
  const frame = useRef(null);
  const reduced = useReducedMotion();
  const language = getLanguage().code;
  const animation = variants[variant] || variants[0];

  useEffect(() => {
    function receive(event) {
      if (event.source === frame.current?.contentWindow && event.data === "mazbot:loader-complete") onComplete();
    }
    window.addEventListener("message", receive);
    const deadline = window.setTimeout(onComplete, reduced ? 650 : 10500);
    return () => {
      window.removeEventListener("message", receive);
      window.clearTimeout(deadline);
    };
  }, [onComplete, reduced]);

  return <div className="launch-screen" data-variant={animation} role="status" aria-label={t("Loading Mazbot")}>
    <iframe ref={frame} title={t("Loading Mazbot")} aria-hidden="true" tabIndex={-1}
      sandbox="allow-scripts" src={'/assets/intro/loaders/' + animation + '.html?lang=' + language} onError={onComplete} />
    <button type="button" className="launch-skip" onClick={onComplete}>{t("Skip")}</button>
  </div>;
}
