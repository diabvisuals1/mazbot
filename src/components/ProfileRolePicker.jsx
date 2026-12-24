import React from 'react';
import { BrandIcon } from './BrandVisual.jsx';
import { t } from '../data/messages.js';
import './profile-role-picker.css';

const roles = [
  ['nurse', 'Nurse'], ['caregiver', 'Babysitter'], ['gardener', 'Gardener'],
  ['driver', 'Driver'], ['chef', 'Chef'],
];
const genders = ['Female', 'Male'];
const originals = { 'Male-nurse': 'nurse', 'Male-caregiver': 'caregiver', 'Male-gardener': 'gardener', 'Female-chef': 'chef' };

export function profileRoleCharacter(profession, gender) {
  const role = roles.find(([id]) => id === profession);
  if (!role || !genders.includes(gender)) return null;
  const file = originals[gender + '-' + profession] || gender.toLowerCase() + '-' + profession;
  return { id: role[0], label: role[1], image: '/assets/roles/portraits/' + file + '.webp' };
}

export function ProfileRoleBadge({ character, decorative = false }) {
  return character && <img className="profile-role-badge" src={character.image} alt={decorative ? '' : t(character.label)} />;
}

export default function ProfileRolePicker({ gender, profession, onGenderChange, onProfessionChange, characterOnly = false }) {
  const selected = profileRoleCharacter(profession, gender);
  const characters = genders.includes(gender) ? roles.map(([id]) => profileRoleCharacter(id, gender)) : [];
  const groupLabel = gender === 'Female' ? 'Showing female characters' : 'Showing male characters';

  return <div className="profile-role-picker">
    <fieldset className="profile-role-gender">
      <legend>{t('Gender')}</legend>
      <div>{genders.map(option => <button type="button" key={option} aria-pressed={gender === option} onClick={() => onGenderChange(option)}>{t(option)}</button>)}</div>
    </fieldset>
    <details className="profile-role-options">
      <summary>
        {selected ? <img src={selected.image} alt="" /> : <span className="profile-role-empty"><BrandIcon name="person" /></span>}
        <span><strong>{t('Select role')}</strong><small>{selected ? <>{t(selected.label)} · {t(gender)}</> : t(characterOnly ? 'Choose your character' : 'Choose how your role looks')}</small></span>
        <BrandIcon name="down" />
      </summary>
      <p>{t(characters.length ? groupLabel : 'Choose a gender to see characters.')}</p>
      {characters.length > 0 && <div className="profile-role-characters">
        {characters.map(character => <button type="button" key={character.id} aria-pressed={profession === character.id} onClick={() => onProfessionChange(character.id)}>
          <img src={character.image} alt="" loading="lazy" />
          {profession === character.id && <span className="profile-role-check" aria-hidden="true"><BrandIcon name="check" /></span>}
          <strong>{t(character.label)}</strong>
        </button>)}
      </div>}
    </details>
  </div>;
}
