import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { BrandIcon } from '../components/BrandVisual.jsx';
import HelperDashboardIcon from '../components/HelperDashboardIcon.jsx';
import Dialog from '../components/Dialog.jsx';
import { readHelperDocument, saveHelperDocument } from '../data/helperDocuments.js';
import { uid } from '../data/workflow.js';

const MotionLink = motion.create(Link);
export const teamArt = '/assets/company/team.png';
export const profileArt = '/assets/helper-home/final/profile-badge.webp';

export function CompanyPage({ children, className = '' }) {
  return <main className={'company-page ' + className}>{children}</main>;
}

export function CompanyAction({ children, to, secondary = false, ...props }) {
  const reduced = useReducedMotion();
  const Component = to ? MotionLink : motion.button;
  return <Component {...(to ? { to } : { type: 'button' })} {...props} className={'company-action' + (secondary ? ' secondary' : '')}
    whileTap={reduced ? undefined : { scale: .97 }}>{children}</Component>;
}

export function CompanyIcon({ name }) {
  return ['team', 'requests', 'jobs', 'chat'].includes(name) ? <HelperDashboardIcon name={name} /> : <BrandIcon name={name} />;
}

export function CompanyPill({ children, tone = 'cream' }) {
  return <span className={'company-pill ' + tone}>{children}</span>;
}

export function CompanyChips({ options, value, onSelect, label }) {
  return <div className="company-chips" role="group" aria-label={label}>{options.map(option => {
    const [key, text] = Array.isArray(option) ? option : [option, option];
    const selected = Array.isArray(value) ? value.includes(key) : value === key;
    return <button key={key} type="button" aria-pressed={selected} onClick={() => onSelect(key)}>{text}</button>;
  })}</div>;
}

export function CompanyEmpty({ title, detail, to, action, art = profileArt }) {
  return <section className="company-empty"><img src={art} alt="" /><h2>{title}</h2>
    {detail && <p>{detail}</p>}{to && <CompanyAction to={to}>{action}</CompanyAction>}</section>;
}

export function CompanyDialog({ title, onClose, children, sheet = false, className = '', closing, onExited }) {
  return createPortal(<div className={`company-dialog ${className}`}><Dialog title={title} onClose={onClose} sheet={sheet} closing={closing} onExited={onExited}>{children}</Dialog></div>, document.querySelector('.device') || document.body);
}

export function CompanyDocument({ label, file, onChange, required = false, readOnly = false }) {
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [preview, setPreview] = useState('');
  const pending = useRef(false);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  async function select(replacement) {
    if (!replacement || pending.current) return;
    if (!['application/pdf','image/jpeg','image/png'].includes(replacement.type) || replacement.size === 0 || replacement.size > 8 * 1024 * 1024) {
      setError('Choose a PDF, JPG or PNG up to 8 MB.');
      return;
    }
    pending.current = true;
    setBusy(true);
    setError('');
    try {
      const id = uid();
      await saveHelperDocument(id, replacement);
      onChange({ id, name: replacement.name, type: replacement.type, size: replacement.size });
    } catch { setError('The file could not be saved. Try again.'); }
    finally { pending.current = false; setBusy(false); }
  }

  async function open() {
    setError('');
    try {
      const blob = await readHelperDocument(file.id);
      if (!blob) throw new Error();
      setPreview(URL.createObjectURL(blob));
    } catch { setError('This file is missing from this device.'); }
  }

  return <section className="company-file-card">
    <span className="company-icon-box"><CompanyIcon name="requests" /></span>
    <div><h3>{label}</h3><p>{file?.name || (required ? 'Required for review' : 'Optional')}</p></div>
    <CompanyPill tone={file?'mint':'cream'}>{busy?'Saving…':file?'Saved':'Missing'}</CompanyPill>
    <div className="company-file-actions">
      {!readOnly && <label className="company-file-picker"><input type="file" accept=".pdf,.jpg,.jpeg,.png"
        aria-label={label} disabled={busy} onChange={event=>{const chosen=event.target.files[0]; event.target.value=''; void select(chosen);}} />{file?'Replace':'Choose File'}</label>}
      {file && <button onClick={open} type="button">Preview</button>}
      {!readOnly && file && <button onClick={()=>{setError('');onChange(null);}} disabled={busy} type="button">Remove</button>}
    </div>
    {error && <p className="flow-error" role="alert">{error}</p>}
    {preview && <CompanyDialog title={label} onClose={()=>setPreview('')}>
      {file.type.startsWith('image/') ? <img className="company-file-preview" src={preview} alt={file.name} />:
        <><iframe className="company-pdf" title={file.name} src={preview} /><a href={preview} target="_blank" rel="noreferrer">Open PDF in a new tab</a></>}
    </CompanyDialog>}
  </section>;
}

export function CompanyPhoto({ value, onChange, label = 'Upload Profile Photo' }) {
  const [error,setError] = useState(''), [busy,setBusy] = useState(false);
  async function select(file) {
    if (!file) return;
    if (!['image/jpeg','image/png','image/webp'].includes(file.type) || file.size > 8*1024*1024 || !file.size) {
      setError('Choose a JPG, PNG or WebP up to 8 MB.'); return;
    }
    setBusy(true);
    setError('');
    const url=URL.createObjectURL(file);
    try {
      const photo=new Image();
      photo.src=url;
      await photo.decode();
      const canvas=document.createElement('canvas');
      const scale=Math.min(1, 256/Math.max(photo.width,photo.height));
      canvas.width=Math.max(1,Math.round(photo.width*scale));
      canvas.height=Math.max(1,Math.round(photo.height*scale));
      canvas.getContext('2d').drawImage(photo,0,0,canvas.width,canvas.height);
      onChange(canvas.toDataURL('image/webp',.86));
    } catch { setError('This image could not be opened. Choose a different one.'); }
    finally { URL.revokeObjectURL(url);setBusy(false); }
  }
  return <div className="company-photo">
    <label className="company-photo-picker">
      <span>{value ? <img src={value} alt="Profile preview" /> : <CompanyIcon name="camera" />}</span>
      <input type="file" aria-label={label} accept="image/jpeg,image/png,image/webp" disabled={busy}
        onChange={event=>{const file=event.target.files[0];event.target.value='';void select(file);}} />
      {busy?'Preparing photo…':value?'Replace Photo':label}
    </label>
    {value && <button type="button" onClick={()=>onChange('')}>Remove photo</button>}
    {error && <p role="alert" className="flow-error">{error}</p>}
  </div>;
}
