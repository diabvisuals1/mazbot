import { t } from "../data/messages.js";
import React, { useState } from 'react';
import { photoSource, bookingHelperPortrait } from '../data/helperPortrait.js';
import { helperDirectory } from '../data/workflow.js';
import { useApp } from '../context/ScreenContext.jsx';
import '../styles/helper-portrait.css';

export default function HelperPortrait({ photo, name, className = '', alt = '', loading, ...props }) {
  const source = photoSource(photo);
  const [failed, setFailed] = useState('');
  const classes = ('helper-portrait ' + className).trim();
  const initials = name?.trim().split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase();
  return source && source !== failed
    ? <img data-morph={name ? 'helper:' + name.trim().toLowerCase() : undefined} {...props} className={classes} src={source} alt={alt} loading={loading} onError={() => setFailed(source)}/>
    : <span {...props} className={classes+' helper-portrait-placeholder'} role={alt?'img':undefined}
      aria-label={t(alt||undefined)} aria-hidden={alt?undefined:true}>{t(initials || '–')}</span>;
}

export function BookingHelperPortrait({ booking, ...props }) {
  const { workflow } = useApp();
  return <HelperPortrait name={booking.helper} photo={bookingHelperPortrait(booking, workflow, helperDirectory)} {...props}/>;
}
