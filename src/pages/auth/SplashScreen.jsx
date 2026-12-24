import React, { useEffect, useRef, useState } from 'react';
import { getLanguage } from '../../data/language.js';
import { t } from '../../data/messages.js';
import Welcome from './2140-2420.jsx';

export default function SplashScreen({ ui, active }) {
  const frame = useRef(null);
  const [useFallback, setUseFallback] = useState(false);
  const language = getLanguage().code;
  const go = ui.go;

  useEffect(() => {
    if (!active || useFallback) return;
    const timer = window.setTimeout(() => setUseFallback(true), 3000);
    function receive(event) {
      if (event.source !== frame.current?.contentWindow) return;
      if (event.data === 'mazbot:splash-ready') window.clearTimeout(timer);
      if (event.data === 'mazbot:splash-start') go('/onboarding');
      if (event.data === 'mazbot:splash-login') go('/auth');
    }
    window.addEventListener('message', receive);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('message', receive);
    };
  }, [active, language, go, useFallback]);

  return useFallback ? <Welcome ui={ui} /> : <div className="splash-screen">
    {active && <iframe ref={frame} sandbox="allow-scripts" title={t('Welcome to Mazbot.')}
      src={'/assets/intro/splash.html?lang=' + language} onError={() => setUseFallback(true)} />}
  </div>;
}
