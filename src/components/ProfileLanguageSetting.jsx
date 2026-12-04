import React, { useEffect, useRef } from 'react';
import { useApp } from '../context/ScreenContext.jsx';
import { t } from '../data/messages.js';
import { BrandIcon } from './BrandVisual.jsx';

export default function ProfileLanguageSetting() {
  const { language, modal, setModal } = useApp();
  const button = useRef(null);
  const wasOpen = useRef(false);
  const open = modal === 'language';
  useEffect(() => {
    if (wasOpen.current && !open) button.current?.focus({ preventScroll: true });
    wasOpen.current = open;
  }, [open]);

  return <button ref={button} type="button" className="profile-language-setting" aria-haspopup="dialog"
    aria-expanded={open} onClick={() => setModal('language')}>
    <span>{t('Language')}</span>
    <span className="profile-language-selection">
      <bdi lang={language.code} dir={language.dir}>{language.name}</bdi>
      <BrandIcon name="chevron" />
    </span>
  </button>;
}
