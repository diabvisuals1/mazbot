import React, { useEffect, useRef, useState } from 'react';
import { BrandIcon } from './BrandVisual.jsx';
import HelperPortrait from './HelperPortrait.jsx';
import ProfileRolePicker from './ProfileRolePicker.jsx';
import { profilePortrait } from '../data/helperPortrait.js';
import { t } from '../data/messages.js';

export function HelperIdentityPhoto({ photo, name, className = '', ...props }) {
  return photo ? <HelperPortrait {...props} photo={photo} name={name} className={className} />
    : <span className={`helper-portrait helper-identity-placeholder ${className}`} aria-hidden="true"><BrandIcon name="person" /></span>;
}

export default function HelperIdentityEditor({ profile, onCancel, onSave }) {
  const [firstName, setFirst] = useState(() => (profile.name || '').trim().split(/\s+/)[0]);
  const [lastName, setLast] = useState(() => (profile.name || '').trim().split(/\s+/).slice(1).join(' '));
  const [gender, setGender] = useState(profile.gender || '');
  const [profession, setProfession] = useState(profile.profession || '');
  const [avatar, setAvatar] = useState(profile.avatar || '');
  const [reading, setReading] = useState(false);
  const [error, setError] = useState('');
  const fileInput = useRef(null), reader = useRef(null), title = useRef(null);
  useEffect(() => {
    title.current?.focus({ preventScroll: true });
    return () => { if (reader.current?.readyState === FileReader.LOADING) reader.current.abort(); };
  }, []);

  function upload(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 1024 * 1024) {
      setError('Choose a JPG, PNG or WebP under 1 MB.');
      return;
    }
    const pending = new FileReader();
    reader.current = pending;
    pending.onload = () => { setAvatar(pending.result); setReading(false); setError(''); };
    pending.onerror = () => { setReading(false); setError('Could not read that image. Try another.'); };
    setReading(true);
    pending.readAsDataURL(file);
  }

  function submit(event) {
    event.preventDefault();
    const name = [firstName.trim(), lastName.trim()].filter(Boolean).join(' ');
    if (!firstName.trim()) { setError('Enter a name before saving.'); return; }
    onSave({ name, gender, profession, ...(avatar !== (profile.avatar || '') ? { avatar } : {}) });
  }

  return <form className="helper-identity-editor" onSubmit={submit}>
    <h3 ref={title} tabIndex={-1}>{t('Edit profile')}</h3>
    <div className="helper-edit-photo">
      <HelperIdentityPhoto photo={avatar || profilePortrait(profile)} name={firstName} />
      <div><strong>{t('Profile photo')}</strong><button type="button" onClick={()=>fileInput.current.click()} disabled={reading}><BrandIcon name="upload" />{t('Upload photo')}</button></div>
      <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={upload} />
    </div>
    <div className="helper-edit-names">
      <label>{t('First name')}<input autoComplete="given-name" dir="auto" value={firstName} onChange={event=>setFirst(event.target.value)} required maxLength={35} /></label>
      <label>{t('Second name')}<input autoComplete="family-name" dir="auto" value={lastName} onChange={event=>setLast(event.target.value)} maxLength={40} /></label>
    </div>
    <ProfileRolePicker gender={gender} profession={profession} onGenderChange={setGender} onProfessionChange={setProfession} />
    {error && <p role="alert">{t(error)}</p>}
    <div className="helper-edit-actions"><button type="button" onClick={onCancel}>{t('Cancel')}</button><button type="submit" disabled={reading}>{t('Save changes')}</button></div>
  </form>;
}
