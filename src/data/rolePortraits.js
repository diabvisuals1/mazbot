const portraits = [
  { id: 'casual', label: 'Casual portrait', gender: 'Male' },
  { id: 'nurse', label: 'Nurse portrait', gender: 'Male' },
  { id: 'caregiver', label: 'Caregiver portrait', gender: 'Male' },
  { id: 'gardener', label: 'Gardener portrait', gender: 'Male' },
  { id: 'business', label: 'Business portrait', gender: 'Male' },
  { id: 'chef', label: 'Chef portrait', gender: 'Female' },
].map(portrait => ({ ...portrait, image: '/assets/roles/portraits/' + portrait.id + '.webp' }));

const preferred = { owner: 'casual', helper: 'nurse', company: 'business' };

export function rolePortraits(role, gender) {
  return portraits.filter(portrait => !gender || portrait.gender === gender).sort(
    (a, b) => Number(b.id === preferred[role]) - Number(a.id === preferred[role]),
  );
}
