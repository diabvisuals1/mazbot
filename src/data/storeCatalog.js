import catalog from './catalog.json';
import { mobilityGroups, mobilityProducts } from './mobilityCatalog.js';
import { cleaningGroups, cleaningProducts } from './cleaningCatalog.js';
import { nursingGroups, nursingProducts } from './nursingCatalog.js';

export const storeCategories = [
  { id: 'Mobility', label: 'Mobility aids', image: '912df.png', description: 'Comfort and support for everyday movement.' },
  { id: 'Monitoring', label: 'Monitoring Equipment', image: '9d2af.png', description: 'Monitoring equipment for babies, older adults and home safety.' },
  { id: 'Nursing', label: 'Nursing supplies', image: 'store-categories/nursing-kit.webp', description: 'Care essentials for your loved ones.' },
  { id: 'Cleaning', label: 'Cleaning supplies', image: 'cleaning-bucket.webp', description: 'A little help keeping things fresh.' },
];

export const monitoringGroups = [
  { id: 'baby-care', label: 'Baby Care' },
  { id: 'elderly-care', label: 'Elderly Care' },
  { id: 'home-safety', label: 'Home Safety' },
];

export const storeSections = new Map([
  ['Monitoring', {
    path: '/store/monitoring', groups: monitoringGroups,
    filterLabel: 'Monitoring group', filterImage: '/assets/9d2af.png',
    resultsLabel: 'Monitoring products', moreLabel: 'More monitoring equipment',
    productLabel: 'Monitoring Equipment', description: 'Part of the MAZBOT monitoring equipment collection.',
  }],
  ['Mobility', {
    path: '/store/mobility', groups: mobilityGroups,
    filterLabel: 'Mobility aid type', filterImage: '/assets/912df.png',
    resultsLabel: 'Mobility aids', moreLabel: 'More mobility aids',
    productLabel: 'Mobility aids', description: 'Part of the MAZBOT mobility aids collection.',
    hero: { title: 'Support for everyday movement', action: 'View wheelchair', productId: 'manual-wheelchair' },
  }],
  ['Cleaning', {
    path: '/store/cleaning', groups: cleaningGroups,
    filterLabel: 'Cleaning supply type', filterImage: '/assets/cleaning-bucket.webp',
    resultsLabel: 'Cleaning supplies', moreLabel: 'More cleaning supplies',
    productLabel: 'Cleaning supplies', description: 'Part of the MAZBOT cleaning supplies collection.',
    hero: { title: 'A cleaner home starts here', action: 'View cleaning kit', productId: 'deep-cleaning-kit' },
  }],
  ['Nursing', {
    path: '/store/nursing', groups: nursingGroups,
    filterLabel: 'Nursing supply type', filterImage: '/assets/store-categories/nursing-kit.webp',
    resultsLabel: 'Nursing supplies', moreLabel: 'More nursing supplies',
    productLabel: 'Nursing supplies', description: 'Part of the MAZBOT nursing supplies collection.',
    hero: { title: 'Everyday care essentials', action: 'View nursing bag', productId: 'professional-nursing-bag' },
  }],
]);

const [baby, care, home] = monitoringGroups;

// Prices are sample catalogue values for the existing demo checkout.
const monitoringProducts = [
  ['baby-video-monitor', 'Baby Video Monitor', 1850, baby.id],
  ['sos-smartwatch', 'SOS Smartwatch', 1490, care.id],
  ['motion-detector', 'Motion Sensor', 420, home.id],
  ['wireless-caregiver-pager', 'Wireless Caregiver Pager', 690, care.id],
  ['audio-baby-monitor', 'Audio Baby Monitor', 750, baby.id],
  ['smart-baby-sock', 'Smart Baby Sock', 2200, baby.id],
  ['baby-breathing-monitor', 'Baby Breathing Monitor', 1590, baby.id],
  ['smart-nursery-thermometer', 'Smart Nursery Thermometer', 470, baby.id],
  ['baby-sleep-tracker', 'Baby Sleep Tracker', 1150, baby.id],
  ['emergency-sos-button', 'Emergency SOS Button', 440, care.id],
  ['fall-detection-watch', 'Fall Detection Watch', 1890, care.id],
  ['gps-tracking-bracelet', 'GPS Tracking Bracelet', 1390, care.id],
  ['bed-exit-alarm', 'Bed Exit Alarm', 950, care.id],
  ['smart-medication-dispenser', 'Smart Medication Dispenser', 1790, care.id],
  ['smart-door-sensor', 'Smart Door Sensor', 350, home.id],
  ['water-leak-detector', 'Water Leak Detector', 490, home.id],
  ['smoke-detector', 'Smoke Detector', 680, home.id],
  ['smart-doorbell', 'Smart Doorbell', 1650, home.id],
  ['smart-door-lock', 'Smart Door Lock', 2690, home.id],
];

export const cameraOfferId = '2051:3083';

const storeEntries = Object.entries(catalog.products).map(([id, item]) => {
  if (item.key === 'Ramp') return [id, mobilityProducts.get('portable-wheelchair-ramp')];
  if (item.key === 'Blood pressure monitor') return [id, nursingProducts.get('digital-blood-pressure-monitor')];
  if (item.key === 'Monitoring Camera') {
    return [id, { ...item, id, category: 'Monitoring', group: home.id, image: '/assets/9d2af.png' }];
  }
  return [id, { ...item, id, category: 'Nursing' }];
});

export const storeProductsById = new Map([
  ...storeEntries,
  ...monitoringProducts.map(([id, name, price, group], index) => [
    id,
    {
      id, key: id, name, price, group, category: 'Monitoring',
      image: '/assets/monitoring-products/' + id + '.webp',
      featured: index < 4,
      aliases: id === 'motion-detector' ? ['Motion Detector'] : undefined,
    },
  ]),
  ...mobilityProducts,
  ...cleaningProducts,
  ...nursingProducts,
]);

const uniqueProducts = new Map();
for (const [id, product] of storeProductsById) {
  // Keep old links and saved IDs without displaying duplicate products.
  if (id !== product.id) continue;
  if (!uniqueProducts.has(product.key)) uniqueProducts.set(product.key, product);
}
export const storeProducts = [...uniqueProducts.values()];

export function storeProductLabel(item) {
  return storeSections.get(item.category)?.groups.find(group => group.id === item.group)?.label
    ?? storeCategories.find(category => category.id === item.category)?.label;
}
