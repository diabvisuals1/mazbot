// The six approved MAZBOT portraits, in the order supplied for the prototype.
const profiles = [
  ['sample-company-amal', '2051:1448', 'Amal Mostafa', 'b2a63.png', ['Nanny', 'Housekeeping', 'Cleaning'], 'Nasr City', 4, 4.7, 475],
  ['sample-company-souad', 'featured-souad-ibrahim', 'Souad Ibrahim', 'e91be.png', ['Housekeeping', 'Cooking', 'Cleaning', 'House management'], 'Nasr City', 8, 4.9, 475],
  ['sample-company-fatma', 'featured-fatma-el-sayed', 'Fatma El-Sayed', '8526c.png', ['Caretaking', 'Nursing'], 'Heliopolis', 9, 4.9, 550],
  ['sample-company-hoda', '2051:1492', 'Hoda Mahmoud', '867ad.png', ['Caretaking', 'Nursing'], 'New Cairo', 6, 4.6, 450],
  ['sample-company-eman', '2051:1437', 'Eman Ragab', '6ceb4.png', ['Nanny', 'Cleaning', 'Driving'], 'New Cairo', 5, 4.6, 400],
  ['sample-company-shaimaa', '2051:1481', 'Shaimaa Ali', '6a1c3.png', ['Housekeeping', 'Cleaning', 'Gardening', 'Dog walking'], 'Sheikh Zayed', 4, 4.4, 430],
];

export const featuredHelpers = profiles.map(([id, legacyId, name, file, services, location, experience, rating, price]) => ({
  id, legacyId, name, image: '/assets/' + file, services, location, experience, rating, price,
  // Nationality here is fictional seed data for the demo profiles.
  nationality: 'Egyptian',
  days: [0, 1, 2, 3, 4, 5, 6],
}));
