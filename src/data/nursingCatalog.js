export const nursingGroups = [
  { id: 'medical-equipment', label: 'Medical equipment' },
  { id: 'nursing-essentials', label: 'Nursing essentials' },
  { id: 'first-aid-wound-care', label: 'First aid & wound care' },
  { id: 'medical-protection', label: 'Protective supplies' },
  { id: 'patient-elderly-care', label: 'Patient & elderly care' },
  { id: 'bedside-equipment', label: 'Bedside equipment' },
  { id: 'nursing-uniforms', label: 'Nursing uniforms' },
];

const [equipment, essentials, firstAid, protection, patient, bedside, uniforms] = nursingGroups;

// Sample prices in EGP for the existing demo checkout.
const featured = [
  ['professional-nursing-bag', 'Professional Nursing Bag', 790, essentials.id],
  ['digital-blood-pressure-monitor', 'Digital Blood Pressure Monitor', 300, equipment.id],
  ['first-aid-kit', 'First Aid Kit', 520, firstAid.id],
  ['stethoscope', 'Stethoscope', 650, equipment.id],
  ['disposable-medical-gloves', 'Disposable Medical Gloves', 140, protection.id],
  ['medical-wedge-pillow', 'Medical Wedge Pillow', 620, patient.id],
  ['patient-call-button', 'Patient Call Button', 480, bedside.id],
  ['nursing-scrubs', 'Nursing Scrubs', 590, uniforms.id],
];

const catalogue = [
  ...featured,
  ['digital-thermometer', 'Digital Thermometer', 145, equipment.id],
  ['infrared-forehead-thermometer', 'Infrared Forehead Thermometer', 660, equipment.id],
  ['pulse-oximeter', 'Pulse Oximeter', 480, equipment.id],
  ['blood-glucose-meter', 'Blood Glucose Meter', 620, equipment.id],
  ['nebulizer', 'Nebulizer', 1150, equipment.id],
  ['oxygen-concentrator', 'Oxygen Concentrator', 15900, equipment.id],
  ['medical-scissors', 'Medical Scissors', 150, essentials.id],
  ['medical-penlight', 'Medical Penlight', 180, essentials.id],
  ['medicine-organizer', 'Medicine Organizer', 125, essentials.id],
  ['pill-cutter', 'Pill Cutter', 100, essentials.id],
  ['medical-instrument-tray', 'Medical Instrument Tray', 280, essentials.id],
  ['sterile-gauze-pads', 'Sterile Gauze Pads', 85, firstAid.id],
  ['adhesive-bandages', 'Adhesive Bandages', 65, firstAid.id],
  ['elastic-bandages', 'Elastic Bandages', 85, firstAid.id],
  ['medical-tape', 'Medical Tape', 55, firstAid.id],
  ['antiseptic-wipes', 'Antiseptic Wipes', 75, firstAid.id],
  ['wound-dressing-kit', 'Wound Dressing Kit', 280, firstAid.id],
  ['surgical-masks', 'Surgical Masks', 100, protection.id],
  ['face-shield', 'Face Shield', 110, protection.id],
  ['disposable-medical-gown', 'Disposable Medical Gown', 140, protection.id],
  ['hand-sanitizer', 'Hand Sanitizer', 85, protection.id],
  ['adult-diapers', 'Adult Diapers', 235, patient.id],
  ['disposable-underpads', 'Disposable Underpads', 180, patient.id],
  ['waterproof-mattress-protector', 'Waterproof Mattress Protector', 590, patient.id],
  ['patient-cleansing-wipes', 'Patient Cleansing Wipes', 115, patient.id],
  ['bedpan', 'Bedpan', 190, patient.id],
  ['portable-urinal', 'Portable Urinal', 160, patient.id],
  ['adjustable-medical-bed', 'Adjustable Medical Bed', 14500, bedside.id],
  ['overbed-table', 'Overbed Table', 1450, bedside.id],
  ['pressure-relief-air-mattress', 'Pressure Relief Air Mattress', 2350, bedside.id],
  ['iv-stand', 'IV Stand', 940, bedside.id],
  ['nursing-shoes', 'Nursing Shoes', 690, uniforms.id],
];

export const nursingProducts = new Map(catalogue.map(([id, name, price, group], index) => {
  const legacyMonitor = id === 'digital-blood-pressure-monitor';
  return [id, {
    id, name, price, group, category: 'Nursing',
    key: legacyMonitor ? 'Blood pressure monitor' : id,
    aliases: legacyMonitor ? ['Blood pressure monitor'] : undefined,
    image: '/assets/nursing-products/' + id + '.webp',
    featured: index < featured.length,
  }];
}));
