import React, { useEffect, useRef, useState } from 'react';
import { BrandIcon } from './BrandVisual.jsx';
import HelperPortrait from './HelperPortrait.jsx';
import { profilePortrait } from '../data/helperPortrait.js';
import { t } from '../data/messages.js';

const professions = [
  ['nurse', 'Nurse'], ['caregiver', 'Babysitter'], ['gardener', 'Gardener'], ['driver', 'Driver'], ['chef', 'Chef'],
];
const originals = { 'Male-nurse': 'nurse', 'Male-caregiver': 'caregiver', 'Male-gardener': 'gardener', 'Female-chef': 'chef' };

export function helperRoleCharacter(profession, gender) {
  const role = professions.find(([id]) => id === profession);
  if (!role || !['Female', 'Male'].includes(gender)) return null;
  return {
    id: role[0], label: role[1],
    image: '/assets/roles/portraits/' + (originals[gender + '-' + profession] || gender.toLowerCase() + '-' + profession) + '.webp',
  };
}

export function HelperIdentityPhoto({ photo, name, className = '' }) {
  return photo ? <HelperPortrait photo={photo} name={name} className={className} />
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

  const role = helperRoleCharacter(profession, gender);
  const characters = gender ? professions.map(([id]) => helperRoleCharacter(id, gender)) : [];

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
    <fieldset className="helper-edit-gender">
      <legend>{t('Gender')}</legend>
      <div>{['Female','Male'].map(option=><button type="button" key={option} aria-pressed={gender===option} onClick={()=>setGender(option)}>{t(option)}</button>)}</div>
    </fieldset>
    <details className="helper-edit-profession">
      <summary>
        {role ? <img src={role.image} alt="" /> : <span className="helper-edit-role-empty"><BrandIcon name="person" /></span>}
        <span><strong>{t('Select role')}</strong><small>{role ? <>{t(role.label)} · {t(gender)}</> : t('Choose how your role looks')}</small></span>
        <BrandIcon name="down" />
      </summary>
      <p>{t(gender === 'Female' ? 'Showing female characters' : gender === 'Male' ? 'Showing male characters' : 'Choose a gender to see characters.')}</p>
      {!!characters.length && <div className="helper-role-characters">
        {characters.map(character=><button type="button" key={character.id} aria-pressed={profession===character.id} onClick={()=>setProfession(character.id)}>
          <img src={character.image} alt="" loading="lazy" />
          {profession===character.id && <span className="helper-role-check" aria-hidden="true"><BrandIcon name="check" /></span>}
          <strong>{t(character.label)}</strong>
        </button>)}
      </div>}
    </details>
    {error && <p role="alert">{t(error)}</p>}
    <div className="helper-edit-actions"><button type="button" onClick={onCancel}>{t('Cancel')}</button><button type="submit" disabled={reading}>{t('Save changes')}</button></div>
  </form>;
}
