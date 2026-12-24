export const cleaningGroups = [
  { id: 'cleaning-tools', label: 'Cleaning tools' },
  { id: 'mops-floor', label: 'Mops & floor cleaning' },
  { id: 'cleaning-equipment', label: 'Cleaning equipment' },
  { id: 'cleaning-products', label: 'Cleaning products' },
  { id: 'laundry-care', label: 'Laundry & fabric care' },
  { id: 'protective-supplies', label: 'Protective supplies' },
  { id: 'cleaning-organization', label: 'Cleaning organization' },
  { id: 'cleaning-kits', label: 'Cleaning kits' },
];

const [tools, floor, equipment, products, laundry, protection, storage, kits] = cleaningGroups;

// Sample prices in EGP for the existing demo checkout.
const featured = [
  ['deep-cleaning-kit', 'Deep Cleaning Kit', 950, kits.id],
  ['spin-mop-and-bucket', 'Spin Mop and Bucket', 780, floor.id],
  ['cordless-vacuum-cleaner', 'Cordless Vacuum Cleaner', 3950, equipment.id],
  ['microfiber-cloth-set', 'Microfiber Cloth Set', 120, tools.id],
  ['multipurpose-cleaner', 'Multipurpose Cleaner', 95, products.id],
  ['folding-drying-rack', 'Folding Drying Rack', 760, laundry.id],
  ['rubber-cleaning-gloves', 'Rubber Cleaning Gloves', 75, protection.id],
  ['cleaning-supply-caddy', 'Cleaning Supply Caddy', 220, storage.id],
];

const catalogue = [
  ...featured,
  ['cleaning-sponge-set', 'Cleaning Sponge Set', 65, tools.id],
  ['scrubbing-brush', 'Scrubbing Brush', 90, tools.id],
  ['floor-squeegee', 'Floor Squeegee', 145, tools.id],
  ['broom-and-dustpan-set', 'Broom and Dustpan Set', 280, tools.id],
  ['extendable-feather-duster', 'Extendable Feather Duster', 230, tools.id],
  ['window-cleaning-kit', 'Window Cleaning Kit', 410, tools.id],
  ['spray-mop', 'Spray Mop', 540, floor.id],
  ['flat-microfiber-mop', 'Flat Microfiber Mop', 350, floor.id],
  ['steam-mop', 'Steam Mop', 2490, floor.id],
  ['floor-scrubbing-brush', 'Floor Scrubbing Brush', 210, floor.id],
  ['collapsible-cleaning-bucket', 'Collapsible Cleaning Bucket', 275, floor.id],
  ['robot-vacuum-cleaner', 'Robot Vacuum Cleaner', 7250, equipment.id],
  ['handheld-vacuum-cleaner', 'Handheld Vacuum Cleaner', 1490, equipment.id],
  ['carpet-cleaning-machine', 'Carpet Cleaning Machine', 6500, equipment.id],
  ['portable-steam-cleaner', 'Portable Steam Cleaner', 1890, equipment.id],
  ['electric-scrubbing-brush', 'Electric Scrubbing Brush', 980, equipment.id],
  ['mattress-vacuum-cleaner', 'Mattress Vacuum Cleaner', 2350, equipment.id],
  ['glass-cleaner', 'Glass Cleaner', 80, products.id],
  ['floor-cleaner', 'Floor Cleaner', 110, products.id],
  ['kitchen-degreaser', 'Kitchen Degreaser', 135, products.id],
  ['bathroom-cleaner', 'Bathroom Cleaner', 100, products.id],
  ['disinfectant-spray', 'Disinfectant Spray', 140, products.id],
  ['furniture-polish', 'Furniture Polish', 125, products.id],
  ['carpet-stain-remover', 'Carpet Stain Remover', 150, products.id],
  ['laundry-detergent', 'Laundry Detergent', 180, laundry.id],
  ['fabric-softener', 'Fabric Softener', 145, laundry.id],
  ['laundry-basket', 'Laundry Basket', 285, laundry.id],
  ['garment-steamer', 'Garment Steamer', 1690, laundry.id],
  ['lint-roller', 'Lint Roller', 85, laundry.id],
  ['waterproof-cleaning-apron', 'Waterproof Cleaning Apron', 175, protection.id],
  ['disposable-face-masks', 'Disposable Face Masks', 95, protection.id],
  ['disposable-shoe-covers', 'Disposable Shoe Covers', 105, protection.id],
  ['protective-goggles', 'Protective Goggles', 160, protection.id],
  ['professional-cleaning-trolley', 'Professional Cleaning Trolley', 2850, storage.id],
  ['refillable-spray-bottle', 'Refillable Spray Bottle', 150, storage.id],
  ['wall-mounted-mop-holder', 'Wall-Mounted Mop Holder', 250, storage.id],
  ['waste-sorting-bin', 'Waste Sorting Bin', 580, storage.id],
  ['garbage-bag-rolls', 'Garbage Bag Rolls', 90, storage.id],
  ['basic-cleaning-kit', 'Basic Cleaning Kit', 450, kits.id],
  ['kitchen-cleaning-kit', 'Kitchen Cleaning Kit', 570, kits.id],
  ['bathroom-cleaning-kit', 'Bathroom Cleaning Kit', 520, kits.id],
  ['move-in-cleaning-kit', 'Move-In Cleaning Kit', 1190, kits.id],
  ['professional-housekeeping-kit', 'Professional Housekeeping Kit', 1690, kits.id],
];

export const cleaningProducts = new Map(catalogue.map(([id, name, price, group], index) => {
  const legacySprayBottle = id === 'refillable-spray-bottle';
  return [id, {
    id, name, price, group, category: 'Cleaning',
    key: legacySprayBottle ? 'Cleaning spray bottle' : id,
    aliases: legacySprayBottle ? ['Cleaning spray bottle'] : undefined,
    image: '/assets/cleaning-products/' + id + '.webp',
    featured: index < featured.length,
  }];
}));
