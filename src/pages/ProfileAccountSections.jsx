import { t } from "../data/messages.js";
import React from 'react';
import { Link } from 'react-router-dom';
import { BrandIcon } from '../components/BrandVisual.jsx';
import ProfileLanguageSetting from '../components/ProfileLanguageSetting.jsx';

export function ProfileAccountDetails({ title, description, fields }) {
  return <details className="persona-profile-panel persona-profile-details">
    <summary><span>{t(title)}</span><BrandIcon name="chevron" /></summary>
    {description && <p dir="auto">{t(description)}</p>}
    <dl>{fields.map(([label, value]) => <div key={label}><dt>{t(label)}</dt><dd dir="auto" className={value ? undefined : 'missing'}>{t(value || 'Not added')}</dd></div>)}</dl>
  </details>;
}

export function ProfileAccountLinks({ onLogout }) {
  return <section className="persona-profile-panel persona-profile-account" aria-label={t("Account settings")}>
    <ProfileLanguageSetting />
    <Link to="/flow/support">{t("Help & support ")}<BrandIcon name="chevron" /></Link>
    <Link to="/roles">{t("Switch account type ")}<BrandIcon name="chevron" /></Link>
    <button type="button" onClick={onLogout}>{t("Log out ")}<BrandIcon name="exit" /></button>
  </section>;
}
