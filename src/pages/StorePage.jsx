import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useSearchParams } from 'react-router-dom';
import { useApp } from '../context/ScreenContext.jsx';
import { motion, useReducedMotion } from 'motion/react';
import Dialog from '../components/Dialog.jsx';
import StoreAdd from '../components/StoreAdd.jsx';
import { BrandIcon } from '../components/BrandVisual.jsx';
import { matchesLocalized, t } from '../data/messages.js';
import { cameraOfferId, storeCategories, storeProductLabel, storeProducts, storeProductsById, storeSections } from '../data/storeCatalog.js';
import './store-catalog.css';

const defaults = { category: 'All', group: 'All', min: '', max: '', saved: false, sort: 'recommended' };
const categoryOptions = storeCategories.map(({ id, label }) => ({ id, label }));
const allOption = { id: 'All', label: 'All' };
const offer = storeProductsById.get(cameraOfferId);
const recommended = ['Ramp', 'Blood pressure monitor', 'Monitoring Camera', 'manual-wheelchair']
  .map(key => storeProducts.find(item => item.key === key)).filter(Boolean);
const savedIdsByKey = new Map();
for (const [id, product] of storeProductsById) {
  if (!savedIdsByKey.has(product.key)) savedIdsByKey.set(product.key, []);
  savedIdsByKey.get(product.key).push(id);
}

function FilterChoices({ options, selection, onChange, includeAll = true, className = 'store-filter-chips' }) {
  return <div className={className}>
    {(includeAll ? [allOption, ...options] : options).map(({ id, label }) => (
      <button key={id} type="button" aria-pressed={selection === id} onClick={() => onChange(id)}>{t(label)}</button>
    ))}
  </div>;
}

function ProductCard({ product, saved, quantity, onSave, onView, onAdd, onRemove, home, order, settled }) {
  const reduced = useReducedMotion();
  const label = storeProductLabel(product);
  const save = <motion.button type="button" whileTap={reduced ? undefined : { scale: .72 }} transition={{ type: 'spring', stiffness: 500, damping: 12 }} className="store-product-save" aria-label={t(saved ? 'Remove from saved products' : 'Save product') + ' · ' + t(product.name)} aria-pressed={saved} onClick={onSave}>
    <BrandIcon name="heart" filled={saved} />
  </motion.button>;
  return <motion.article layout={reduced ? false : 'position'} layoutDependency={order} initial={settled && !reduced ? { opacity: 0, scale: .94 } : false} animate={{ opacity: 1, scale: 1 }}
    transition={{ duration: .28, ease: [.22, 1, .36, 1] }} className="store-product" data-category={product.category} data-group={product.group}>
    <button type="button" className="store-product-image" data-morph={'product:' + product.key} aria-label={t('View product') + ' · ' + t(product.name)} onClick={onView}>
      <img src={product.image} alt="" loading="lazy" decoding="async" />
    </button>
    {home && save}
    <div className="store-product-copy">
      <small>{t(label)}</small>
      <button type="button" className="store-product-name" onClick={onView}>{t(product.name)}</button>
      <strong>{t('EGP ' + product.price.toLocaleString('en-EG'))}</strong>
      <div className="store-product-actions">
        {!home && save}
        <StoreAdd name={product.name} quantity={quantity} onAdd={onAdd} onRemove={onRemove} />
      </div>
    </div>
  </motion.article>;
}

function StoreFilter({ draft, onChange, onReset, onApply, onClose, onExited, closing, section, total }) {
  const invalidRange = draft.min !== '' && draft.max !== '' && Number(draft.min) > Number(draft.max);
  const filterField = section ? 'group' : 'category';
  return <Dialog title={t('Filter products')} sheet closing={closing} onExited={onExited} onClose={onClose}>
    <div className="store-filter">
      <div className="store-filter-intro">
        <img src={section?.filterImage ?? '/assets/9d2af.png'} alt="" />
        <p><strong>{t('Find the right equipment')}</strong></p>
        <button type="button" onClick={onReset}>{t('Reset')}</button>
      </div>
      <fieldset>
        <legend>{t(section?.filterLabel ?? 'Category')}</legend>
        <FilterChoices options={section?.groups ?? categoryOptions} selection={draft[filterField]} onChange={value => onChange(filterField, value)} />
      </fieldset>
      <fieldset>
        <legend>{t('Price range ')}<small>{t('EGP')}</small></legend>
        <div className="store-price-fields">
          <label>{t('From')}<input type="number" min="0" placeholder="0" value={draft.min} onChange={event => onChange('min', event.target.value)} /></label>
          <label>{t('To')}<input type="number" min="0" placeholder={t('Any price')} value={draft.max} onChange={event => onChange('max', event.target.value)} /></label>
        </div>
        {invalidRange && <p role="alert">{t('Minimum price must be below maximum.')}</p>}
      </fieldset>
      <label className="store-sort">{t('Sort by')}
        <select value={draft.sort} onChange={event => onChange('sort', event.target.value)}>
          <option value="recommended">{t('Recommended')}</option>
          <option value="low">{t('Price: low to high')}</option>
          <option value="high">{t('Price: high to low')}</option>
          <option value="name">{t('Name: A to Z')}</option>
        </select>
      </label>
      <label className="store-saved">{t('Saved products only')}<input type="checkbox" checked={draft.saved} onChange={event => onChange('saved', event.target.checked)} /></label>
      <button type="button" className="store-apply" disabled={invalidRange} onClick={onApply}>{t('Show results (' + total + ')')}</button>
    </div>
  </Dialog>;
}

export default function StorePage({ sectionId }) {
  const [params] = useSearchParams();
  const initialCategory = params.get('category');
  const category = sectionId ?? initialCategory;
  const section = storeSections.get(category);
  const onStoreHome = !section;
  const monitoring = category === 'Monitoring';
  const hero = section?.hero;
  const heroProduct = hero && storeProductsById.get(hero.productId);
  const app = useApp();
  const [filters, setFilters] = useState(() => ({
    ...defaults,
    category: !section && categoryOptions.some(option => option.id === initialCategory) ? initialCategory : 'All',
  }));
  const [draft, setDraft] = useState(defaults);
  const [sheet, setSheet] = useState('closed');
  const count = Object.keys(defaults).filter(key => filters[key] !== defaults[key]).length;
  const browse = !count && !app.query.trim();
  const showAll = params.get('view') === 'all';
  const showRecommendations = onStoreHome && browse && !showAll;

  useEffect(() => {
    if (sheet !== 'closing') return;
    const timer = setTimeout(() => setSheet('closed'), 380);
    return () => clearTimeout(timer);
  }, [sheet]);
  useEffect(() => {
    if (showAll && onStoreHome) document.getElementById('store-results')?.scrollIntoView({ block: 'start' });
  }, [showAll, onStoreHome]);

  const idsFor = product => savedIdsByKey.get(product.key);
  const isSaved = product => idsFor(product).some(id => app.saved.includes(id));
  const getMatches = filter => storeProducts.filter(product =>
    (section ? product.category === category : filter.category === 'All' || product.category === filter.category) &&
    (filter.group === 'All' || product.group === filter.group) &&
    (!filter.saved || isSaved(product)) &&
    (filter.min === '' || product.price >= Number(filter.min)) &&
    (filter.max === '' || product.price <= Number(filter.max)) &&
    matchesLocalized(app.query, product.name, storeProductLabel(product), ...(product.aliases ?? [])),
  );
  const results = getMatches(filters);
  if (filters.sort === 'low') results.sort((a, b) => a.price - b.price);
  if (filters.sort === 'high') results.sort((a, b) => b.price - a.price);
  if (filters.sort === 'name') results.sort((a, b) => t(a.name).localeCompare(t(b.name)));
  const featured = section && browse ? results.filter(product => product.featured) : [];
  const remaining = showRecommendations ? recommended : featured.length ? results.filter(product => !product.featured) : results;
  const order = [...featured, ...remaining].map(product => product.id).join();
  const settled = useRef(false);
  useEffect(() => { settled.current = true; }, []);
  const view = product => app.act({ action: 'product', card: product.id });
  const selectCategory = id => setFilters(current => ({ ...current, category: current.category === id ? 'All' : id }));
  const selectGroup = group => setFilters(current => ({ ...current, group }));
  const renderProduct = product => <ProductCard
    key={product.id}
    product={product}
    home={onStoreHome}
    saved={isSaved(product)}
    order={order}
    settled={settled.current}
    quantity={app.cart.find(item => item.key === product.key)?.quantity ?? 0}
    onRemove={() => app.updateCart(product.key, -1)}
    onSave={() => app.setSaved(current => current.some(id => idsFor(product).includes(id))
      ? current.filter(id => !idsFor(product).includes(id))
      : [...current, product.id])}
    onView={() => view(product)}
    onAdd={() => app.act({ action: 'store-add', card: product.id })}
  />;

  return <main className={'store-page' + (onStoreHome ? ' store-page--home' : '')}>
    <div className="store-search">
      {onStoreHome && <BrandIcon name="search" />}
      <input type="search" aria-label={t('Search products')} placeholder={t('Search products')} value={app.query} onChange={event => app.setQuery(event.target.value)} />
      <button type="button" aria-label={t('Filter products')} onClick={() => { setDraft(filters); setSheet('open'); }}>
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <path d="M3 6h18M3 12h18M3 18h18" />
          <circle cx="8" cy="6" r="2" fill="white" /><circle cx="16" cy="12" r="2" fill="white" /><circle cx="10" cy="18" r="2" fill="white" />
        </svg>
        {count > 0 && <b>{t(count)}</b>}
      </button>
    </div>
    {monitoring ? <>
      <section className="store-monitoring-offer">
        <div>
          <span>{t('Best price')}</span>
          <h2>{t(offer.name)}</h2>
          <strong>{t('EGP ' + offer.price)}</strong>
          <button type="button" onClick={() => view(offer)}>{t('View product')}</button>
        </div>
        <img data-morph={'product:' + offer.key} src={offer.image} alt="" />
      </section>
      <div role="group" aria-label={t('Monitoring group')}>
        <FilterChoices className="store-monitoring-groups" options={section.groups} selection={filters.group} onChange={selectGroup} />
      </div>
    </> : heroProduct ? <>
      <section className="store-collection-hero" data-morph={'category:' + category} data-category={category}>
        <div>
          <h2>{t(hero.title)}</h2>
          <button type="button" onClick={() => view(heroProduct)}>{t(hero.action)}</button>
        </div>
        <img src={heroProduct.image} alt="" />
      </section>
      <section className="store-collection-types" aria-labelledby="collection-types">
        <div className="store-section-title">
          <h2 id="collection-types">{t('Shop by type')}</h2>
          <button type="button" aria-pressed={filters.group === 'All'} onClick={() => selectGroup('All')}>{t('All')}</button>
        </div>
        <FilterChoices className="store-collection-groups" options={section.groups} selection={filters.group} onChange={selectGroup} includeAll={false} />
      </section>
    </> : <>
      <section className="store-banner store-banner--home">
        <div>
          <h1>{t('A smarter home')}</h1>
          <Link to="/store/monitoring">{t('Shop offers')} <BrandIcon name="arrow" /></Link>
        </div>
        <figure><img data-morph={'product:' + offer.key} src={offer.image} alt={t('Home monitoring camera')} /></figure>
      </section>
      <div className="store-section-title">
        <h2>{t('Shop by category')}</h2>
        <Link to="/store/categories">{t('View all')}</Link>
      </div>
      <div className="store-categories">
        {storeCategories.map(({ id, label, image }) => {
          const content = <><span data-morph={'category:' + id}><img src={'/assets/' + image} alt="" /></span><b>{t(id)}</b></>;
          const path = storeSections.get(id)?.path;
          return path
            ? <Link key={id} aria-label={t(label)} to={path}>{content}</Link>
            : <button type="button" key={id} aria-label={t(label)} aria-pressed={filters.category === id} onClick={() => selectCategory(id)}>{content}</button>;
        })}
      </div>
    </>}
    <div className="store-section-title" id="store-results">
      <h2>{t(featured.length ? 'Featured picks' : showRecommendations ? 'Recommended for you' : section?.resultsLabel ?? categoryOptions.find(option => option.id === filters.category)?.label ?? 'For your home')}</h2>
      {showRecommendations
        ? <Link to="/store?view=all">{t('View all')} <BrandIcon name="chevron" /></Link>
        : !featured.length && <span aria-live="polite">{t(results.length + ' products')}</span>}
    </div>
    {count > 0 && <button type="button" className="store-clear" onClick={() => setFilters(defaults)}>{t('Clear filters ×')}</button>}
    {featured.length > 0 && <>
      <div className="store-grid">{featured.map(renderProduct)}</div>
      <div className="store-section-title">
        <h2>{t(section.moreLabel)}</h2>
        <span>{t(remaining.length + ' products')}</span>
      </div>
    </>}
    <div className="store-grid">{remaining.map(renderProduct)}</div>
    {!results.length && <div className="store-empty">
      <img src="/assets/b713a.png" alt="" />
      <h2>{t('No products found')}</h2>
      <p>{t('Try another category or a wider price range.')}</p>
      <button type="button" onClick={() => { setFilters(defaults); app.setQuery(''); }}>{t('Reset search & filters')}</button>
    </div>}
    {sheet !== 'closed' && createPortal(<StoreFilter
      draft={draft}
      onChange={(key, value) => setDraft(current => ({ ...current, [key]: value }))}
      onReset={() => setDraft(defaults)}
      onApply={() => { setFilters(draft); setSheet('closing'); }}
      onClose={() => setSheet('closing')}
      onExited={() => setSheet('closed')}
      closing={sheet === 'closing'}
      section={section}
      total={getMatches(draft).length}
    />, document.querySelector('.device'))}
  </main>;
}
