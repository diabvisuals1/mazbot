import React from 'react';
import Dialog from './Dialog.jsx';
import { BrandIcon } from './BrandVisual.jsx';
import { languages, setLanguage } from '../data/language.js';

export default function LanguageSheet({ language, onClose }) {
  function choose(option) {
    onClose();
    setLanguage(option.code);
  }

  return <Dialog
    sheet
    className="language-sheet"
    title={language.title}
    titleIcon={<BrandIcon name="globe" />}
    lang={language.code}
    dir={language.dir}
    closeLabel={language.closeLabel}
    onClose={onClose}
  >
    <ul className="language-options">
      {languages.map(option => {
        const selected = option.code === language.code;
        return <li key={option.code}>
          <button type="button" data-interactive aria-pressed={selected} onClick={() => choose(option)}>
            <bdi lang={option.code} dir={option.dir}>{option.name}</bdi>
            <span className="language-option-check" aria-hidden="true">{selected && <BrandIcon name="check" />}</span>
          </button>
        </li>;
      })}
    </ul>
  </Dialog>;
}
