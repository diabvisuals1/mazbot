export const mobilityGroups = [
  { id: 'wheelchairs-transport', label: 'Wheelchairs & transport' },
  { id: 'walking-aids', label: 'Walking aids' },
  { id: 'accessibility-equipment', label: 'Accessibility equipment' },
  { id: 'bathroom-assistance', label: 'Bathroom assistance' },
  { id: 'bed-transfer', label: 'Bed & transfer assistance' },
  { id: 'wheelchair-accessories', label: 'Wheelchair accessories' },
];

const [transport, walking, accessibility, bathroom, transfer, accessories] = mobilityGroups;

// Demo prices in EGP. Keep the portable ramp compatible with existing cart and saved items.
const products = [
  ['manual-wheelchair', 'Manual Wheelchair', 4950, transport.id],
  ['rollator-walker-with-seat', 'Rollator Walker with Seat', 2850, walking.id],
  ['portable-wheelchair-ramp', 'Portable Wheelchair Ramp', 300, accessibility.id],
  ['quad-cane', 'Quad Cane', 590, walking.id],
  ['shower-chair', 'Shower Chair', 1250, bathroom.id],
  ['forearm-crutches', 'Forearm Crutches', 950, walking.id],
  ['bed-safety-rail', 'Bed Safety Rail', 1450, transfer.id],
  ['mobility-scooter', 'Mobility Scooter', 26500, transport.id],
  ['electric-wheelchair', 'Electric Wheelchair', 22900, transport.id],
  ['folding-wheelchair', 'Folding Wheelchair', 6250, transport.id],
  ['transport-chair', 'Transport Chair', 3850, transport.id],
  ['standard-walker', 'Standard Walker', 1100, walking.id],
  ['folding-walking-cane', 'Folding Walking Cane', 450, walking.id],
  ['underarm-crutches', 'Underarm Crutches', 890, walking.id],
  ['threshold-ramp', 'Threshold Ramp', 750, accessibility.id],
  ['stair-lift', 'Stair Lift', 39500, accessibility.id],
  ['adjustable-grab-bars', 'Adjustable Grab Bars', 700, accessibility.id],
  ['doorway-support-handles', 'Doorway Support Handles', 650, accessibility.id],
  ['bath-transfer-bench', 'Bath Transfer Bench', 1950, bathroom.id],
  ['raised-toilet-seat', 'Raised Toilet Seat', 980, bathroom.id],
  ['commode-chair', 'Commode Chair', 1650, bathroom.id],
  ['toilet-safety-frame', 'Toilet Safety Frame', 1050, bathroom.id],
  ['patient-transfer-belt', 'Patient Transfer Belt', 620, transfer.id],
  ['patient-lifting-hoist', 'Patient Lifting Hoist', 18700, transfer.id],
  ['transfer-board', 'Transfer Board', 900, transfer.id],
  ['swivel-seat-cushion', 'Swivel Seat Cushion', 750, transfer.id],
  ['standing-assistance-frame', 'Standing Assistance Frame', 1750, transfer.id],
  ['pressure-relief-cushion', 'Pressure Relief Cushion', 850, accessories.id],
  ['wheelchair-storage-bag', 'Wheelchair Storage Bag', 520, accessories.id],
  ['adjustable-footrests', 'Adjustable Footrests', 820, accessories.id],
  ['wheelchair-tray', 'Wheelchair Tray', 720, accessories.id],
  ['wheelchair-cup-holder', 'Wheelchair Cup Holder', 320, accessories.id],
];

const aliases = {
  'rollator-walker-with-seat': ['Rollator Walker'],
  'portable-wheelchair-ramp': ['Ramp', 'Portable Ramp'],
  'bed-safety-rail': ['Bed Safety Rails'],
};

export const mobilityProducts = new Map(products.map(([id, name, price, group], index) => [
  id,
  {
    id, name, price, group, category: 'Mobility',
    key: id === 'portable-wheelchair-ramp' ? 'Ramp' : id,
    image: '/assets/mobility-products/' + id + '.webp',
    featured: index < 8,
    aliases: aliases[id],
  },
]));
