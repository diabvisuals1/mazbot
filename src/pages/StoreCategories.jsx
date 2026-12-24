import React from 'react';
import { Link } from 'react-router-dom';
import { t } from '../data/messages.js';
import { storeCategories, storeSections } from '../data/storeCatalog.js';

export default function StoreCategories() {
  return <main className="store-category-page">
    <header>
      <span>{t('THE MAZBOT STORE')}</span>
      <h1>{t('Find what your')}<br />{t('home needs.')}</h1>
      <p>{t('Explore our categories.')}</p>
    </header>
    <div className="store-category-grid">
      {storeCategories.map(({ id, label, image, description }) => (
        <Link key={id} to={storeSections.get(id)?.path ?? '/store?category=' + id} className={'store-category-card category-' + id.toLowerCase()}>
          <span className="store-category-art" data-morph={'category:' + id}><img src={'/assets/' + image} alt="" /></span>
          <h2>{t(label)}</h2>
          <p>{t(description)}</p>
          <span className="store-category-link">{t('Explore ')}
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6" /></svg>
          </span>
        </Link>
      ))}
    </div>
    <Link className="store-browse-all" to="/store">{t('Browse all products')}</Link>
  </main>;
}
